"""Pure functions: ERP response in, plain records out. No network, so each is tested on saved responses."""

import re
from datetime import date, datetime
from typing import Iterable, Optional

from bs4 import BeautifulSoup

from .models import AdvocateProfile, CaseRef, CauseListItem, Clerk, CommonOrderScope, DocLink, EFiling

_SP = re.compile(r"get_sp_det\(\s*'([^']+)'\s*,\s*'([^']*)'\s*,\s*'([^']*)'")
_GETDOC = re.compile(r"GetDoc_detils\(\s*'([^']*)'\s*,\s*'([^']*)'\s*,\s*'([^']*)'\s*,\s*'([^']*)'\s*,\s*'([^']*)'"
                     r"\s*,\s*'([^']*)'\s*,\s*'([^']*)'\s*,\s*'([^']*)'")
_SCOPE = re.compile(r"SERIAL\s*NOS?\.?\s*(\d+)\s*(?:TO|-)\s*(\d+)(?:.{0,40}?BOARD\s+DATED\s+(\d{1,2}-\d{1,2}-\d{4}))?",
                    re.I | re.S)


def _day(text: Optional[str]) -> Optional[date]:
    """'23-11-2026', '2026-11-23', '2026-11-23 00:00:00' or '12-Sep-2016' to a date; None if it is none of those."""
    words = (text or "").split()
    if not words:
        return None
    for fmt in ("%d-%m-%Y", "%Y-%m-%d", "%d-%b-%Y"):
        try:
            return datetime.strptime(words[0], fmt).date()
        except ValueError:
            continue
    return None


def _text(html: str) -> str:
    return re.sub(r"\s+", " ", BeautifulSoup(html or "", "lxml").get_text(" ", strip=True))


def parse_my_pending(payload: dict) -> tuple[list[CaseRef], int]:
    """The DataTables reply of /get_adv_pending_by_mainhead: (cases on this page, total across pages)."""
    cases = []
    for row in payload.get("data") or []:
        doc = row.get("document") or ""
        fil = re.search(r"data-filno='(\d+)'", doc)
        no = re.search(r"data-caseno='([^']+)'", doc)
        if not fil:   # no filing number means we cannot open the case; skipping it here would hide it
            raise ValueError(f"My Cases row without a filing number: {str(row)[:80]}")
        cases.append(CaseRef(fil_no=fil[1], case_no=(no[1] if no else row.get("case_no", "")).strip(),
                             party=_text(row.get("party", "")), mainhead=(row.get("mainhead") or "").strip(),
                             next_date=_day(row.get("tentative_cl_dt"))))
    return cases, int(payload.get("recordsTotal") or 0)


def parse_cause_list(html: str, board_date: date) -> list[CauseListItem]:
    """The fragment of /get_cl_records_advocate. 'No Record Found' gives []. Video-call links are never read:
    they carry the advocate's own email address."""
    if "dv_getdetails" not in (html or ""):
        return []
    soup = BeautifulSoup(html, "lxml")
    items, judge = [], ""
    for el in soup.select("div.bg-primary.text-white, div.dv_getdetails"):
        if "dv_getdetails" not in (el.get("class") or []):
            judge = el.get_text(" ", strip=True)
            continue
        m = _GETDOC.search(el.get("onclick", ""))
        if not m:
            continue
        fil, serial, j1, j2, j3, j4, j5, head = m.groups()
        label = el.get_text(" ", strip=True)
        badge = el.select_one(".cl_maincase")
        case_no = label.replace(badge.get_text(strip=True), "", 1).strip() if badge else label
        items.append(CauseListItem(board_date, judge, int(serial), case_no, fil, (j1, j2, j3, j4, j5), head))
    return items


def parse_doc_links(html: str) -> list[DocLink]:
    """Rows of a case tab that open a PDF. The kind comes from the table's header, not from the address."""
    soup = BeautifulSoup(html or "", "lxml")
    out = []
    for table in soup.find_all("table"):
        head = [h.get_text(" ", strip=True).lower() for h in table.find_all("th")]
        if "judgement/orders" in head:
            kind = "order"
        elif head[:2] == ["srno", "order"]:
            kind = "scanned_order"
        else:
            kind = "paperbook"
        for tr in table.find_all("tr"):
            m = _SP.search(tr.get("onclick", ""))
            if not m:
                continue
            cells = [td.get_text(" ", strip=True) for td in tr.find_all("td")]
            if kind == "order":
                label, when, page = (cells[1] if len(cells) > 1 else ""), (cells[1] if len(cells) > 1 else ""), None
            elif kind == "scanned_order":
                label, page, when = cells[1], cells[2], cells[3]
            else:  # "SNo, Document, Page, Date"; Page reads like "1 - 15"
                label, page, when = cells[1], cells[2] if len(cells) > 2 else "", cells[-1]
            first = re.match(r"\s*(\d+)", page or "")
            out.append(DocLink(url=m[1], doc_id=m[2], kind=kind, label=label.strip(), date=_day(when),
                               page=int(first[1]) if first else None))
    return out


def parse_get_doc(payload: dict) -> list[dict]:
    """The paper-book index (JSON of /get_doc): description, filing date and page range per document."""
    return [{"description": d.get("docdesc"), "filed_on": _day(d.get("fil_dt")), "from_page": d.get("fp"),
             "to_page": d.get("tp"), "pages": d.get("np"), "pdf_name": d.get("pdf_name")}
            for d in payload.get("data") or []]


def parse_common_order_scope(text: str) -> Optional[CommonOrderScope]:
    """'... MATTERS NOTIFIED AT SERIAL Nos. 701 to 733 ON THE BOARD DATED 23-11-2026' gives (701, 733, 23 Nov)."""
    if not re.search(r"COMMON\s+ORDER", text or "", re.I):
        return None
    m = _SCOPE.search(text)
    if not m:
        return None
    first, last = int(m[1]), int(m[2])
    return CommonOrderScope(min(first, last), max(first, last), _day(m[3]))


def cases_in_scope(scope: CommonOrderScope, items: Iterable[CauseListItem]) -> list[CauseListItem]:
    """Cause-list entries a common order applies to: same board date, serial inside the range. A case whose serial
    is unknown is never linked."""
    return [i for i in items if scope.covers(i.serial) and (scope.board_date is None or i.board_date == scope.board_date)]


def parse_profile(html: str, include_sensitive: bool = False) -> AdvocateProfile:
    """The advocate profile page (/advocate/form). Identity sits in read-only label pairs; the rest in form fields."""
    soup = BeautifulSoup(html or "", "lxml")
    ident = {}
    for lab in soup.select("label.text-bold"):
        nxt = lab.find_next_sibling("label")
        if nxt is not None:
            ident[lab.get_text(" ", strip=True).rstrip(": ").lower()] = nxt.get_text(" ", strip=True)
    if "enrolment number" not in ident:
        raise ValueError("this does not look like the advocate profile page")

    def val(name: str) -> str:
        el = soup.find(attrs={"name": name})
        return (el.get("value") or "").strip() if el is not None else ""

    def chosen(name: str) -> list:
        sel = soup.find("select", attrs={"name": name})
        return [o.get_text(" ", strip=True) for o in sel.find_all("option", selected=True) if o.get("value")] if sel else []

    def radio(name: str) -> str:
        """The visible label of the ticked radio button ('Male', 'Yes'), so no value codes are guessed."""
        r = soup.find("input", attrs={"name": name, "type": "radio", "checked": True})
        lab = soup.find("label", attrs={"for": r.get("id")}) if r is not None and r.get("id") else None
        return lab.get_text(" ", strip=True).lower() if lab else ""

    joined = [i.get("value", "").strip() for i in soup.find_all("input", attrs={"name": "joining_date[]"})]
    regno = [i.get("value", "").strip() for i in soup.find_all("input", attrs={"name": "serial_no[]"})]
    names = [(s.find("option", selected=True).get_text(" ", strip=True) if s.find("option", selected=True) and
              s.find("option", selected=True).get("value") else "")
             for s in soup.find_all("select", attrs={"name": "enroled_association[]"})]
    assoc = tuple((n, joined[k] if k < len(joined) else "", regno[k] if k < len(regno) else "")
                  for k, n in enumerate(names) if n)
    sensitive = None
    if include_sensitive:
        sensitive = {"date_of_birth": _day(ident.get("date of birth")), "gender": radio("gender"),
                     "residence_address": val("residence_address_of_advocate"), "residence_pincode": val("residence_pincode"),
                     "residence_state": (chosen("residence_state") or [""])[0],
                     "residence_district": (chosen("residence_district") or [""])[0]}
    return AdvocateProfile(
        bar_council=ident.get("enrolment bar council", ""), enrolment_no=ident.get("enrolment number", ""),
        enrolment_date=_day(ident.get("enrolment date")), full_name=ident.get("advocate full name", ""),
        email=ident.get("email address", ""), mobile=ident.get("mobile number", ""), associations=assoc,
        name_in_cause_list=val("name_of_advocate_in_cause_list"), languages=tuple(chosen("languages_known[]")),
        specialization=val("expertise"), is_senior=radio("is_senior") == "yes",
        senior_notification_no=val("sr_adv_notification_no"), senior_notification_date=_day(val("sr_adv_notification_date")),
        office_address=val("office_address"), office_pincode=val("office_pincode"),
        office_state=(chosen("office_state") or [""])[0], office_district=(chosen("office_district") or [""])[0],
        sensitive=sensitive)


_EMPTY = re.compile(r"no\s+records?\s+(?:found|available)", re.I)
COPY_COLUMNS = ("S.No.", "Application No", "Message", "Recived Date", "Mobile", "Case Status", "Scaning Status")


def parse_table(html: str, table_id: Optional[str] = None, scope: Optional[str] = None) -> list[dict]:
    """The first table (or the one with this id) as rows keyed by header text. No table, or a 'No Records' message,
    gives []. A row with a different number of cells than the header raises: guessing would shift columns."""
    soup = BeautifulSoup(html or "", "lxml")
    root = (soup.select_one(scope) if scope else soup) or BeautifulSoup("", "lxml")   # scope: a CSS selector
    table = root.find("table", id=table_id) if table_id else root.find("table")
    if table is None:
        return []
    head = [h.get_text(" ", strip=True) for h in table.find_all("th")]
    rows = []
    for tr in table.find_all("tr"):
        cells = tr.find_all("td")
        if not cells or (len(cells) == 1 and _EMPTY.search(cells[0].get_text())):
            continue
        if len(cells) != len(head):
            raise ValueError(f"table row has {len(cells)} cells under {len(head)} headers")
        rows.append({h: c.get_text(" ", strip=True) for h, c in zip(head, cells)})
    return rows


def parse_efilings(html: str, completed: bool = True) -> list[EFiling]:
    """/list-e-filing (completed) or /inc-e-filing (incomplete). Completed rows end in a link whose text is the
    e-filing number and whose data-pdf is the filed petition."""
    soup = BeautifulSoup(html or "", "lxml")
    table = soup.find("table")
    if table is None:
        return []
    head = [h.get_text(" ", strip=True) for h in table.find_all("th")]
    need = ["Petitioner", "Respondent", "Case Type", "Filing Date"]
    if any(n not in head for n in need):
        raise ValueError(f"e-filing table headers changed: {head}")
    at = {n: head.index(n) for n in need}
    out = []
    for tr in table.find_all("tr"):
        cells = tr.find_all("td")
        if not cells or (len(cells) == 1 and _EMPTY.search(cells[0].get_text())):
            continue
        txt = lambda n: cells[at[n]].get_text(" ", strip=True)  # noqa: E731
        link = tr.select_one("a[data-pdf]") if completed else None
        out.append(EFiling(txt("Petitioner"), txt("Respondent"), txt("Case Type"), _day(txt("Filing Date")),
                           link.get_text(" ", strip=True) if link else "", (link.get("data-pdf") or "") if link else ""))
    return out


def parse_clerks(html: str) -> list[Clerk]:
    """/myclerk. Reads name, mobile and email only (not the father's name or address)."""
    rows = parse_table(html, "data-table-default")
    out = []
    for r in rows:
        if not {"Name", "Mobile", "Email"} <= r.keys():
            raise ValueError(f"clerk table headers changed: {list(r)}")
        out.append(Clerk(r["Name"], r["Mobile"], r["Email"]))
    return out


def parse_copy_requests(payload: dict) -> list[dict]:
    """The reply of /hccopying/application/myfeedbacklist_dttable. Rows come back as a list of cells or as an object;
    cells are mapped to the page's own column names. (No account we tried had a request, so the row shape is the
    DataTables default and is not yet confirmed on real data.)"""
    out = []
    for row in payload.get("data") or []:
        if isinstance(row, dict):
            out.append({k: _text(str(v)) for k, v in row.items()})
        elif len(row) == len(COPY_COLUMNS):
            out.append({h: _text(str(v)) for h, v in zip(COPY_COLUMNS, row)})
        else:
            raise ValueError(f"copy request row has {len(row)} cells, expected {len(COPY_COLUMNS)}")
    return out
