"""One sync run: read the advocate's matters, fetch the documents we do not hold, report everything.

The store is a small interface so the platform can plug in its own (database and object storage). `DirStore` is a
reference version that keeps files in a folder, used by the live check.

Rules that matter:
- A document is identified by its address and by the SHA-256 of its file; a second run downloads nothing new.
- A case that cannot be read is listed in the report with a reason. It is never skipped quietly.
- Any Blocked or SessionExpired stops the whole run (the account needs attention); a bad single file does not.
"""

import hashlib
import json
from dataclasses import dataclass, field
from datetime import date, timedelta
from pathlib import Path
from typing import Iterable, Optional

from .client import ErpClient
from .errors import BadDocument, Blocked, ErpError, SessionExpired
from .models import CaseRef, DocLink
from .parsers import parse_common_order_scope


@dataclass
class RunReport:
    cases_seen: int = 0
    cases_read: int = 0
    documents_new: int = 0
    documents_already_held: int = 0
    common_orders: list = field(default_factory=list)      # (case_no, order date, first serial, last serial)
    not_synced: list = field(default_factory=list)         # (case_no or file, reason)
    stopped: Optional[str] = None                          # set when the run had to stop early
    requests: int = 0


class DirStore:
    """Files by SHA-256 plus index.json of what we hold. Reference only."""

    def __init__(self, folder):
        self.dir = Path(folder)
        self.dir.mkdir(parents=True, exist_ok=True)
        self._index_path = self.dir / "index.json"
        self.index = json.loads(self._index_path.read_text()) if self._index_path.exists() else {}

    def has(self, url: str) -> bool:
        return url in self.index

    def save(self, url: str, meta: dict, pdf: bytes) -> str:
        digest = hashlib.sha256(pdf).hexdigest()
        (self.dir / f"{digest}.pdf").write_bytes(pdf)
        self.index[url] = {**meta, "sha256": digest, "bytes": len(pdf)}
        self._index_path.write_text(json.dumps(self.index, indent=1, default=str))
        return digest


def _pdf_first_pages_text(pdf: bytes, pages: int = 2) -> str:
    import pymupdf
    try:
        with pymupdf.open(stream=pdf, filetype="pdf") as doc:
            return "\n".join(doc[i].get_text() for i in range(min(pages, len(doc))))
    except Exception:
        return ""


def sync_cases(client: ErpClient, store, cases: Iterable[CaseRef], *, parts: tuple = ("OS",),
               kinds: tuple = ("order", "scanned_order"), max_cases: Optional[int] = None) -> RunReport:
    """Fetch the documents of each case in `cases`. `parts` are the case tabs to read; `kinds` which links to keep."""
    rep = RunReport()
    for case in cases:
        if max_cases is not None and rep.cases_seen >= max_cases:
            break
        rep.cases_seen += 1
        try:
            client.open_case(case.fil_no)
            links: list[DocLink] = []
            for code in parts:
                links += client.part(code)
            rep.cases_read += 1
        except (Blocked, SessionExpired) as e:
            rep.stopped = f"{type(e).__name__}: {e}"
            rep.not_synced.append((case.case_no, rep.stopped))
            break
        except ErpError as e:
            rep.not_synced.append((case.case_no, f"{type(e).__name__}: {e}"))
            continue
        for link in links:
            if link.kind not in kinds:
                continue
            if store.has(link.url):
                rep.documents_already_held += 1
                continue
            try:
                pdf = client.download(link.url)
            except BadDocument as e:
                rep.not_synced.append((link.url.rsplit("/", 1)[-1], str(e)))
                continue
            except (Blocked, SessionExpired) as e:
                rep.stopped = f"{type(e).__name__}: {e}"
                break
            store.save(link.url, {"case_no": case.case_no, "fil_no": case.fil_no, "kind": link.kind,
                                  "label": link.label, "date": link.date, "source": "mphc-erp"}, pdf)
            rep.documents_new += 1
            if link.kind == "order":
                scope = parse_common_order_scope(_pdf_first_pages_text(pdf))
                if scope:
                    rep.common_orders.append((case.case_no, link.date, scope.first, scope.last))
        if rep.stopped:
            break
    rep.requests = client.requests_made
    return rep


def select_cases(cases: Iterable[CaseRef], state: dict, listed: set) -> list[CaseRef]:
    """Which matters to open today, so a daily run touches a handful instead of all of them.

    A matter is checked when it is new to us, when its next date moved since we last looked, or when it was on the
    cause list of a day just gone by (its hearing happened, so a new order sheet is likely). `state` maps filing
    number to {"next_date": iso string} and is saved by the caller with `case_state`.
    """
    chosen = []
    for c in cases:
        known = state.get(c.fil_no)
        moved = known is not None and known.get("next_date") != (c.next_date.isoformat() if c.next_date else None)
        if known is None or moved or c.fil_no in listed:
            chosen.append(c)
    return chosen


def case_state(cases: Iterable[CaseRef]) -> dict:
    return {c.fil_no: {"next_date": c.next_date.isoformat() if c.next_date else None} for c in cases}


def listed_filing_numbers(client: ErpClient, today: date, days_back: int = 1) -> set:
    """Filing numbers on the advocate's cause list for today and the previous `days_back` days (one request each)."""
    found = set()
    for n in range(days_back + 1):
        found |= {i.fil_no for i in client.cause_list(today - timedelta(days=n))}
    return found
