#!/usr/bin/env python3
"""Fetch and parse the MPHC ERP Office Report (/ecauselist/get_office_report) for a case.

Reads JSON from stdin:
  { "userId": "...", "password": "...", "fil_no": "...", "case_no": "...", "forceRefresh": false }
Writes JSON to stdout:
  { "ok": true, "report": { "fil_no", "case_no", "badge", "filingInfo", "lastOrderSummary", "statutoryInfo", "prayer", "ias": [...], "fetchedAt" } }
"""

from __future__ import annotations

import json
import re
import sys
from datetime import datetime
from pathlib import Path

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))

from erp_scraper import ErpClient, ErpConfig, ErpError, LoginFailed  # noqa: E402

PDF_DIR = ROOT.parent / "public" / "erp-pdfs"
PDF_DIR.mkdir(parents=True, exist_ok=True)
CACHE_FILE = PDF_DIR / "office_reports.json"


def _clean(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "")).strip()


def parse_office_report_html(html: str, fil_no: str, case_no: str) -> dict:
    soup = BeautifulSoup(html or "", "lxml")
    badge_el = soup.select_one(".badge")
    badge = _clean(badge_el.get_text(" ", strip=True)) if badge_el else ""

    ias: list[dict] = []
    for table in soup.find_all("table"):
        headers = [_clean(th.get_text(" ", strip=True)).lower() for th in table.find_all("th")]
        if any("ia" in h for h in headers):
            for tr in table.find_all("tr"):
                tds = [_clean(td.get_text(" ", strip=True)) for td in tr.find_all("td")]
                if len(tds) >= 3:
                    ias.append({
                        "iaNumber": tds[0],
                        "name": tds[1],
                        "status": tds[2],
                        "filingDate": tds[3] if len(tds) > 3 else "",
                        "filedBy": tds[4] if len(tds) > 4 else "",
                    })
            table.decompose()

    body = soup.select_one(".card-body") or soup
    raw_lines: list[str] = []
    for el in body.select("div.row, p, li"):
        txt = _clean(el.get_text(" ", strip=True))
        if txt and txt != badge and txt not in raw_lines:
            raw_lines.append(txt)

    filing_info = ""
    last_order = ""
    statutory_info = ""
    prayer = ""

    for line in raw_lines:
        low = line.lower()
        if not filing_info and (low.startswith("1.") or "the case no." in low):
            filing_info = re.sub(r"^1\s*\.\s*", "", line)
        elif not last_order and (low.startswith("2.") or "summary of last order" in low):
            last_order = re.sub(r"^2\s*\.\s*summary of last order\s*[-–:]?\s*", "", line, flags=re.I)
            last_order = re.sub(r"^\(show\)\s*", "", last_order, flags=re.I)
        elif not statutory_info and (low.startswith("3.") or "statuary information" in low or "statutory information" in low):
            statutory_info = re.sub(r"^3\s*\.\s*statu[ao]?ry information\s*[-–:]?\s*", "", line, flags=re.I)
        elif not prayer and (low.startswith("4.") or low.startswith("prayer")):
            prayer = re.sub(r"^4\s*\.\s*prayer\s*[-–:]?\s*", "", line, flags=re.I)

    return {
        "fil_no": fil_no,
        "case_no": case_no,
        "badge": badge,
        "filingInfo": filing_info,
        "lastOrderSummary": last_order,
        "statutoryInfo": statutory_info,
        "prayer": prayer,
        "ias": ias,
        "rawLines": raw_lines,
        "fetchedAt": datetime.now().isoformat(),
    }


def main() -> int:
    try:
        req = json.loads(sys.stdin.read() or "{}")
    except Exception:
        print(json.dumps({"ok": False, "message": "Invalid JSON input."}))
        return 0

    fil_no = str(req.get("fil_no") or "").strip()
    case_no = str(req.get("case_no") or fil_no).strip()
    email = str(req.get("userId") or "").strip()
    password = str(req.get("password") or "")
    force_refresh = bool(req.get("forceRefresh"))

    if not fil_no:
        print(json.dumps({"ok": False, "message": "Missing fil_no for Office Report."}))
        return 0

    cache = {}
    if CACHE_FILE.exists():
        try:
            cache = json.loads(CACHE_FILE.read_text(encoding="utf-8"))
        except Exception:
            cache = {}

    if not force_refresh and fil_no in cache:
        print(json.dumps({"ok": True, "cached": True, "report": cache[fil_no]}))
        return 0

    if not email or not password:
        print(json.dumps({"ok": False, "message": "ERP credentials required to fetch live Office Report."}))
        return 0

    try:
        with ErpClient(ErpConfig(), email, password) as client:
            resp = client._ajax(
                "POST",
                "/ecauselist/get_office_report",
                "/ecauselist-advocate",
                data={"fil_no": fil_no},
            )
            report = parse_office_report_html(resp.text, fil_no, case_no)
            cache[fil_no] = report
            CACHE_FILE.write_text(json.dumps(cache, indent=2), encoding="utf-8")
            print(json.dumps({"ok": True, "cached": False, "report": report}))
            return 0
    except LoginFailed:
        print(json.dumps({"ok": False, "message": "ERP rejected credentials."}))
        return 0
    except ErpError as exc:
        print(json.dumps({"ok": False, "message": f"ERP error: {type(exc).__name__}"}))
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
