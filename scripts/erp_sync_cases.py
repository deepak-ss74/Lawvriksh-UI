#!/usr/bin/env python3
"""On-demand sync of ALL ERP tabs (Adv, B, OS, L, REF) for user-selected cases.

Reads JSON from stdin:
  { "erpUrl": "...", "userId": "...", "password": "...", "cases": [{"fil_no": "...", "case_no": "...", "matterName": "..."}] }
Writes JSON to stdout:
  { "ok": true, "documentsByMatter": { "<matterName>": [ErpSyncedDocument, ...] } }
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))

from erp_scraper import ErpClient, ErpConfig, ErpError, LoginFailed  # noqa: E402
from erp_scraper.errors import BadDocument, Blocked, SessionExpired  # noqa: E402
from erp_scraper.sync import DirStore  # noqa: E402

PDF_DIR = ROOT.parent / "public" / "erp-pdfs"
PDF_DIR.mkdir(parents=True, exist_ok=True)
CASE_DOCS_FILE = PDF_DIR / "case_docs_index.json"


def _safe_filename(text: str) -> str:
    return re.sub(r"[^A-Za-z0-9._-]+", "_", (text or "doc").strip()).strip("_")[:64]


def _doc_kind_and_tone(tab: str, label: str, kind: str) -> tuple[str, str, str]:
    upper = (label or "").upper()
    if tab == "OS" or kind in ("order", "scanned_order"):
        if "FINAL" in upper or "JUDG" in upper:
            return "order-sheet", "warm", "Judgment"
        return "order-sheet", "accent", "Order Sheet"
    if tab == "B":
        return "sop", "neutral", "Office / Board (B)"
    if tab == "L":
        return "document", "neutral", "Lower Court (LC)"
    if tab == "REF":
        return "document", "neutral", "Reference (REF)"
    return "document", "neutral", "Paper-Book (Adv)"


def _load_case_docs() -> dict:
    if CASE_DOCS_FILE.exists():
        try:
            return json.loads(CASE_DOCS_FILE.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


def main() -> int:
    try:
        req = json.loads(sys.stdin.read() or "{}")
    except Exception:
        print(json.dumps({"ok": False, "message": "Invalid JSON input."}))
        return 0

    email = (req.get("userId") or "").strip()
    password = req.get("password") or ""
    raw_cases = req.get("cases") or []

    if not email or not password or not raw_cases:
        print(json.dumps({"ok": False, "message": "Missing credentials or cases."}))
        return 0

    batch = raw_cases[:5]
    case_docs_index = _load_case_docs()
    docs_by_matter: dict[str, list[dict]] = {}

    try:
        with ErpClient(ErpConfig(), email, password) as client:
            store = DirStore(PDF_DIR)

            for c in batch:
                fil_no = str(c.get("fil_no") or "")
                case_no = str(c.get("case_no") or fil_no)
                matter_name = str(c.get("matterName") or case_no)
                if not fil_no:
                    continue

                tab_links: list[tuple[str, object]] = []
                adv_links = client.open_case(fil_no)
                for lnk in adv_links:
                    tab_links.append(("Adv", lnk))

                for tab_code in ("OS", "B", "L", "REF"):
                    try:
                        for lnk in client.part(tab_code):
                            tab_links.append((tab_code, lnk))
                    except (Blocked, SessionExpired):
                        raise
                    except ErpError:
                        continue

                case_entries: list[dict] = []
                seen_keys: set[str] = set()

                for tab_code, lnk in tab_links:
                    dedup_key = f"{tab_code}|{lnk.url}|{lnk.label}|{lnk.page}"
                    if dedup_key in seen_keys:
                        continue
                    seen_keys.add(dedup_key)

                    if not store.has(lnk.url):
                        try:
                            pdf_bytes = client.download(lnk.url)
                            store.save(
                                lnk.url,
                                {
                                    "case_no": case_no,
                                    "fil_no": fil_no,
                                    "kind": lnk.kind,
                                    "tab": tab_code,
                                    "label": lnk.label,
                                    "date": lnk.date.isoformat() if lnk.date else None,
                                    "source": "mphc-erp",
                                },
                                pdf_bytes,
                            )
                        except (BadDocument, ErpError):
                            continue

                    meta = store.index.get(lnk.url)
                    if not meta:
                        continue
                    sha = meta.get("sha256", "")
                    kb = round((meta.get("bytes") or 0) / 1024, 1)
                    when = lnk.date.isoformat() if lnk.date else (meta.get("date") or "")
                    doc_kind, tone, tag = _doc_kind_and_tone(tab_code, lnk.label, lnk.kind)
                    page_suffix = f"#page={lnk.page}" if lnk.page else ""
                    page_note = f" · p.{lnk.page}" if lnk.page else ""
                    date_note = f" · {when}" if when else ""
                    title_part = _safe_filename(lnk.label or when or lnk.kind)

                    entry = {
                        "name": f"{case_no.replace('/', '_')}_{tab_code}_{title_part}.pdf",
                        "matter": matter_name,
                        "detail": f"Synced from erp.mphc.gov.in • {tag}{date_note}{page_note}",
                        "tone": tone,
                        "size": f"{kb} KB",
                        "sourceUrl": f"/erp-pdfs/{sha}.pdf",
                        "docKind": doc_kind,
                        "tab": tab_code,
                        "case_no": case_no,
                        "fil_no": fil_no,
                        "date": when,
                    }
                    case_entries.append(entry)

                case_docs_index[fil_no] = case_entries
                docs_by_matter[matter_name] = case_entries

    except LoginFailed:
        print(json.dumps({"ok": False, "message": "ERP rejected credentials."}))
        return 0
    except ErpError as exc:
        print(json.dumps({"ok": False, "message": f"ERP error: {type(exc).__name__}"}))
        return 0

    CASE_DOCS_FILE.write_text(json.dumps(case_docs_index, indent=2), encoding="utf-8")
    print(json.dumps({"ok": True, "documentsByMatter": docs_by_matter}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
