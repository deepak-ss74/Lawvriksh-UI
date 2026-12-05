"""Synchronous client for the MP High Court ERP. One instance is one signed-in session.

The ERP keeps the "current case" in the server-side session: opening a case (getviewcasewise) sets it, and the tab
calls (getpart) name no case. So one session can only work on one case at a time. Never interleave cases, and do
not share an instance between threads.
"""

import base64
import random
import re
import time
from datetime import date
from typing import Iterator, Optional

import httpx
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

from . import endpoints
from .config import ErpConfig
from .errors import BadDocument, Blocked, LoginFailed, LoginPageChanged, SessionExpired
from .models import AdvocateProfile, CaseRef, CauseListItem, Clerk, DocLink, EFiling
from .parsers import (parse_cause_list, parse_clerks, parse_copy_requests, parse_doc_links, parse_efilings,
                      parse_get_doc, parse_my_pending, parse_profile, parse_table)
from .tls import ssl_context

TRANSIENT = (httpx.RemoteProtocolError, httpx.ConnectError, httpx.ReadTimeout, httpx.ConnectTimeout, httpx.ReadError)
_CSRF = re.compile(r'name="csrf-token" content="([^"]+)"')
_FORM_TOKEN = re.compile(r'name="_token" value="([^"]+)"')
_HEX_PARSE = re.compile(r"CryptoJS\.enc\.Hex\.parse\('([0-9a-fA-F]+)'\)")


def encrypt_password(password: str, key_hex: str, iv_hex: str, suffix: Optional[str] = None) -> tuple[str, str]:
    """What the login page's own script does: AES-CBC of password+random digits with zero padding, base64.
    The digits travel in the cookie `cookie_key`. Returns (ciphertext, suffix)."""
    suffix = suffix if suffix is not None else str(random.randint(0, 999_999_999))
    data = (password + suffix).encode()
    data += b"\x00" * (-len(data) % 16)
    enc = Cipher(algorithms.AES(bytes.fromhex(key_hex)), modes.CBC(bytes.fromhex(iv_hex))).encryptor()
    return base64.b64encode(enc.update(data) + enc.finalize()).decode(), suffix


def clean_pdf(raw: bytes) -> Optional[bytes]:
    """The PDF inside a response, or None. Cuts any junk before %PDF and requires an end marker."""
    start = raw.find(b"%PDF", 0, 1024)
    if start < 0:
        return None
    pdf = raw[start:]
    return pdf if len(pdf) >= 1000 and b"%%EOF" in pdf[-2048:] else None


class ErpClient:
    def __init__(self, config: ErpConfig, email: str, password: str, *, transport=None, sleep=time.sleep,
                 clock=time.monotonic):
        self.cfg, self._email, self._password = config, email, password
        self._sleep, self._clock, self._last = sleep, clock, None
        self._csrf = {}
        self.requests_made = 0
        self._http = httpx.Client(
            base_url=config.base_url, timeout=config.timeout_s, follow_redirects=False,
            headers={"User-Agent": config.user_agent}, transport=transport,
            verify=ssl_context() if transport is None else True,
            limits=httpx.Limits(max_keepalive_connections=0))  # the server drops reused connections

    def __enter__(self):
        self.login()
        return self

    def __exit__(self, *exc):
        self.close()

    def close(self):
        try:
            if self._http.cookies.get("laravel_session"):
                self._request("GET", endpoints.LOGOUT)
        except Exception:
            pass   # logging out is courtesy; never let it hide the real error
        self._http.close()

    # ---- plumbing ---------------------------------------------------------------------------------------------

    def _pace(self):
        if self._last is not None:
            wait = self.cfg.min_gap_s - (self._clock() - self._last)
            if wait > 0:
                self._sleep(wait)
        self._last = self._clock()

    def _request(self, method: str, path: str, **kw) -> httpx.Response:
        endpoints.assert_read_only(path, method)
        waits = (0.0,) + tuple(self.cfg.retry_waits_s)
        for attempt, wait in enumerate(waits, 1):
            if wait:
                self._sleep(wait)
            self._pace()
            try:
                self.requests_made += 1
                r = self._http.request(method, path, **kw)
            except TRANSIENT:
                if attempt == len(waits):
                    raise Blocked("the ERP kept dropping connections; stopping for this account") from None
                continue
            if r.status_code in (429, 403):
                raise Blocked(f"the ERP answered {r.status_code}; stopping for this account")
            if r.status_code in (301, 302, 303) and "/login" in r.headers.get("location", "") and path != endpoints.LOGIN:
                raise SessionExpired("the ERP sent us back to the login page")
            if r.status_code >= 500 and attempt < len(waits):
                continue
            return r
        raise Blocked("no usable answer from the ERP")   # pragma: no cover

    def _token(self, page: str) -> str:
        if page not in self._csrf:
            r = self._request("GET", page, headers={"Accept": "text/html"})
            m = _CSRF.search(r.text)
            if not m:
                raise SessionExpired(f"no CSRF token on {page}")
            self._csrf[page] = m[1]
        return self._csrf[page]

    def _ajax(self, method, path, page, *, data=None, params=None) -> httpx.Response:
        token = self._token(page)
        headers = {"X-Requested-With": "XMLHttpRequest", "X-CSRF-TOKEN": token, "Referer": self.cfg.base_url + page}
        if data is not None:
            data = {**data, "_token": token}
        r = self._request(method, path, data=data, params=params, headers=headers)
        if r.status_code == 419:   # page expired: refresh the token once
            self._csrf.pop(page, None)
            token = self._token(page)
            headers["X-CSRF-TOKEN"] = token
            r = self._request(method, path, data={**(data or {}), "_token": token} if data is not None else None,
                              params=params, headers=headers)
            if r.status_code == 419:
                raise SessionExpired("the ERP keeps rejecting our CSRF token")
        r.raise_for_status()
        return r

    # ---- sign in ----------------------------------------------------------------------------------------------

    def login(self) -> None:
        page = self._request("GET", endpoints.LOGIN, headers={"Accept": "text/html"})
        form, keys = _FORM_TOKEN.search(page.text), _HEX_PARSE.findall(page.text)
        if not form or len(keys) < 2 or len(bytes.fromhex(keys[0])) != 16 or len(bytes.fromhex(keys[1])) != 16:
            raise LoginPageChanged("the login page no longer has the form and encryption script this client expects")
        secret, suffix = encrypt_password(self._password, keys[0], keys[1])
        self._http.cookies.set("cookie_key", suffix, domain=self._http.base_url.host, path="/")
        r = self._request("POST", endpoints.LOGIN, data={"_token": form[1], "email": self._email, "password": secret})
        loc = r.headers.get("location", "")
        if r.status_code in (429, 403):
            raise Blocked(f"the ERP answered {r.status_code} to the sign-in")
        if r.status_code not in (301, 302, 303) or "/login" in loc:
            raise LoginFailed("the ERP did not accept the sign-in")
        self._csrf.clear()

    # ---- reading ----------------------------------------------------------------------------------------------

    def fetch_profile(self, include_sensitive: bool = False) -> AdvocateProfile:
        """The advocate's profile (read only; the page's Save button is never used and the method guard forbids it)."""
        r = self._request("GET", endpoints.PROFILE, headers={"Accept": "text/html"})
        if r.status_code != 200:
            raise Blocked(f"the profile page answered {r.status_code}")
        return parse_profile(r.text, include_sensitive)

    def _page(self, path: str) -> str:
        r = self._request("GET", path, headers={"Accept": "text/html"})
        if r.status_code != 200:
            raise Blocked(f"{path} answered {r.status_code}")
        return r.text

    def efilings(self, completed: bool = True) -> list[EFiling]:
        """The advocate's e-filings: completed (/list-e-filing) or incomplete (/inc-e-filing)."""
        return parse_efilings(self._page("/list-e-filing" if completed else "/inc-e-filing"), completed)

    def clerks(self) -> list[Clerk]:
        return parse_clerks(self._page("/myclerk"))

    def inspection_records(self) -> list[dict]:
        """Rows of /inspection/records keyed by the page's own headers; [] when it says 'No Records Available'."""
        return parse_table(self._page("/inspection/records"))

    def copy_requests(self) -> list[dict]:
        """Status of the advocate's certified-copy requests (the page's list with no filter). Read only."""
        page, rows, start = "/hccopying/application/myfeedbacklist", [], 0
        while True:
            data = {"draw": 1 + start // self.cfg.page_size, "start": start, "length": self.cfg.page_size,
                    "search_key": "", "case_status": "", "scan_status": "", "to_dt": ""}
            payload = self._ajax("POST", page + "_dttable", page, data=data).json()
            got = parse_copy_requests(payload)
            rows += got
            start += self.cfg.page_size
            if not got or start >= int(payload.get("recordsTotal") or 0):
                return rows

    def mention_memos(self, from_day: date, to_day: date, branch: int) -> list[dict]:
        """The advocate's mention memos applied for between two dates, every status. branch: 1 Jabalpur, 2
        Indore, 3 Gwalior. Read only: this is the report page, not the memo form. The status filter is not offered:
        on 24 Nov 2026 the ERP answered 500 (an SQL grouping error) to every status except ALL; filter the rows."""
        page = "/mention-memo/advocate-report"
        r = self._ajax("POST", page, page, data={"branch": branch, "report_da": "ALL",
                                                  "from_date": from_day.strftime("%d-%m-%Y"),
                                                  "to_date": to_day.strftime("%d-%m-%Y")})
        return parse_table(r.text, scope="#dv_result")   # the page also holds unrelated modal tables

    def iter_my_cases(self, mainhead: str = "A") -> Iterator[CaseRef]:
        """All High Court matters: A all, M motion, F final, D disposed. Paged; each page is one request."""
        start, seen = 0, set()
        while True:
            params = {"draw": 1 + start // self.cfg.page_size, "start": start, "length": self.cfg.page_size,
                      "mainhead": mainhead, "order[0][column]": 1, "order[0][dir]": "desc",
                      "columns[1][data]": "case_no", "columns[1][name]": "case_no", "columns[1][orderable]": "true"}
            payload = self._ajax("GET", "/get_adv_pending_by_mainhead", "/MyPending", params=params).json()
            cases, total = parse_my_pending(payload)
            for c in cases:
                if c.fil_no not in seen:
                    seen.add(c.fil_no)
                    yield c
            start += self.cfg.page_size
            if not cases or start >= total:
                return

    def cause_list(self, day: date, kind: str = "3") -> list[CauseListItem]:
        """The advocate's cause list for a date. kind: 3 all, 1 motion, 2 final, 5 Lok Adalat."""
        r = self._ajax("POST", "/get_cl_records_advocate", "/ecauselist-advocate",
                       data={"datepicker": day.strftime("%d-%m-%Y"), "mf": kind})
        return parse_cause_list(r.text, day)

    def open_case(self, fil_no: str) -> list[DocLink]:
        """Make this the session's current case. Returns the documents on the first tab (paper-book index)."""
        r = self._ajax("POST", "/ecauselist/getviewcasewise", "/MyPending",
                       data={"get_val": "#default-tab-7", "fil_no": fil_no})
        return parse_doc_links(r.text)

    def part(self, code: str, include_pending_ia: bool = False) -> list[DocLink]:
        """One tab of the current case: OS order sheets, A, B, R, X, V, L (lower court), REF."""
        r = self._ajax("POST", "/ecauselist/getpart", "/MyPending",
                       data={"get_val": code, "str_val": "2" if include_pending_ia else "1"})
        return parse_doc_links(r.text)

    def paper_book_index(self, fil_no: str) -> list[dict]:
        r = self._ajax("POST", "/get_doc", "/MyPending", data={"fil_no": fil_no})
        return parse_get_doc(r.json())

    def download(self, url: str) -> bytes:
        """A document file. Returns a whole, valid PDF or raises."""
        path = url.replace(self.cfg.base_url, "")
        for attempt in (1, 2):
            r = self._request("GET", path)
            pdf = clean_pdf(r.content) if r.status_code == 200 else None
            if pdf:
                return pdf
        raise BadDocument(f"no valid PDF at {path.rsplit('/', 1)[-1]} (status {r.status_code})")
