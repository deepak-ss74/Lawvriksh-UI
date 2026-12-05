#!/usr/bin/env python3
"""Fetch & cache the 7-day E-Cause List (+ Office Reports & OS Order PDFs) or a specific older date live.

Reads JSON from stdin:
  { "userId": "...", "password": "...", "targetDate": "YYYY-MM-DD" (optional), "forceRefresh": false }
Writes JSON to stdout:
  { "ok": true, "days": { "YYYY-MM-DD": [CauseListEntry, ...] }, "fetchedDates": [...] }
"""

from __future__ import annotations

import json
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))

from erp_scraper import ErpClient, ErpConfig, ErpError, LoginFailed  # noqa: E402
from erp_scraper.errors import BadDocument  # noqa: E402
from erp_scraper.sync import DirStore  # noqa: E402

PDF_DIR = ROOT.parent / "public" / "erp-pdfs"
PDF_DIR.mkdir(parents=True, exist_ok=True)
CL_CACHE_FILE = PDF_DIR / "cause_list_7d.json"


def _load_cache() -> dict:
    if CL_CACHE_FILE.exists():
        try:
            return json.loads(CL_CACHE_FILE.read_text(encoding="utf-8"))
        except Exception:
            return {"days": {}, "updatedAt": None}
    return {"days": {}, "updatedAt": None}


def _prune_old_global_days(days_map: dict, keep_days: int = 7) -> dict:
    cutoff = (date.today() - timedelta(days=keep_days - 1)).isoformat()
    return {k: v for k, v in days_map.items() if k >= cutoff}


def _fetch_day_items(client: ErpClient, store: DirStore, target_day: date) -> list[dict]:
    items = client.cause_list(target_day)
    out: list[dict] = []
    for it in items:
        os_docs: list[dict] = []
        try:
            client.open_case(it.fil_no)
            for lnk in client.part("OS"):
                if not store.has(lnk.url):
                    try:
                        pdf = client.download(lnk.url)
                        store.save(
                            lnk.url,
                            {
                                "case_no": it.case_no,
                                "fil_no": it.fil_no,
                                "kind": lnk.kind,
                                "tab": "OS",
                                "label": lnk.label,
                                "date": lnk.date.isoformat() if lnk.date else None,
                                "source": "mphc-erp",
                            },
                            pdf,
                        )
                    except (BadDocument, ErpError):
                        continue
                meta = store.index.get(lnk.url)
                if meta:
                    sha = meta.get("sha256", "")
                    when = lnk.date.isoformat() if lnk.date else (meta.get("date") or "")
                    kb = round((meta.get("bytes") or 0) / 1024, 1)
                    os_docs.append({
                        "name": f"{it.case_no.replace('/', '_')}_{when}_Order.pdf",
                        "detail": f"Synced from erp.mphc.gov.in • Order Sheet ({lnk.kind}) • {when}",
                        "size": f"{kb} KB",
                        "sourceUrl": f"/erp-pdfs/{sha}.pdf",
                        "date": when,
                    })
        except ErpError:
            pass

        out.append({
            "id": f"cl-{it.fil_no}-{it.board_date.isoformat()}",
            "filNo": it.fil_no,
            "serialNo": str(it.serial),
            "caseNumber": it.case_no,
            "caseTitle": it.case_no,
            "court": "High Court of Madhya Pradesh",
            "bench": it.judge or "MP High Court",
            "hearingDate": it.board_date.isoformat(),
            "stage": it.mainhead,
            "officeReportAvailable": True,
            "orderDocs": os_docs,
        })
    return out


def main() -> int:
    try:
        req = json.loads(sys.stdin.read() or "{}")
    except Exception:
        print(json.dumps({"ok": False, "message": "Invalid JSON input."}))
        return 0

    email = str(req.get("userId") or "").strip()
    password = str(req.get("password") or "")
    target_date_str = str(req.get("targetDate") or "").strip()
    force_refresh = bool(req.get("forceRefresh"))

    cache = _load_cache()
    days_map: dict = _prune_old_global_days(cache.get("days") or {}, keep_days=7)

    # Return cached 7-day data immediately if no specific older date requested and cache is populated
    if not target_date_str and not force_refresh and days_map:
        print(json.dumps({
            "ok": True,
            "cached": True,
            "days": days_map,
            "updatedAt": cache.get("updatedAt"),
        }))
        return 0

    # If targetDate is within the 7-day cache and not forced, return immediately
    if target_date_str and not force_refresh and target_date_str in days_map:
        print(json.dumps({
            "ok": True,
            "cached": True,
            "days": days_map,
            "targetDate": target_date_str,
            "targetItems": days_map[target_date_str],
        }))
        return 0

    if not email or not password:
        print(json.dumps({"ok": False, "message": "ERP credentials required to fetch live E-Cause List."}))
        return 0

    try:
        with ErpClient(ErpConfig(), email, password) as client:
            store = DirStore(PDF_DIR)
            if target_date_str:
                d = date.fromisoformat(target_date_str)
                fetched = _fetch_day_items(client, store, d)
                cutoff = (date.today() - timedelta(days=6)).isoformat()
                if target_date_str >= cutoff:
                    days_map[target_date_str] = fetched
                    CL_CACHE_FILE.write_text(
                        json.dumps({"days": days_map, "updatedAt": datetime.now().isoformat()}, indent=2),
                        encoding="utf-8",
                    )
                print(json.dumps({
                    "ok": True,
                    "cached": False,
                    "days": days_map,
                    "targetDate": target_date_str,
                    "targetItems": fetched,
                }))
                return 0

            # Fetch 7-day window (today down to today - 6 days)
            today = date.today()
            for offset in range(7):
                d = today - timedelta(days=offset)
                iso = d.isoformat()
                if not force_refresh and iso in days_map:
                    continue
                days_map[iso] = _fetch_day_items(client, store, d)

            days_map = _prune_old_global_days(days_map, keep_days=7)
            now_iso = datetime.now().isoformat()
            CL_CACHE_FILE.write_text(
                json.dumps({"days": days_map, "updatedAt": now_iso}, indent=2),
                encoding="utf-8",
            )
            print(json.dumps({"ok": True, "cached": False, "days": days_map, "updatedAt": now_iso}))
            return 0
    except LoginFailed:
        print(json.dumps({"ok": False, "message": "ERP rejected credentials."}))
        return 0
    except ErpError as exc:
        print(json.dumps({"ok": False, "message": f"ERP error: {type(exc).__name__}"}))
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
