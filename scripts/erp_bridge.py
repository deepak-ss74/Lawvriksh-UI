#!/usr/bin/env python3
"""Bridge between Next.js /api/erp/connect and erp.mphc.gov.in via ErpClient.

Reads JSON from stdin:
  { "erpUrl": "...", "userId": "...", "password": "...", "syncOptions": {...}, "maxCases": 3 }
Writes ErpConnectResponse JSON to stdout. Passwords are never logged or written to disk.
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))

from erp_scraper import ErpClient, ErpConfig, ErpError, LoginFailed  # noqa: E402
from erp_scraper.sync import DirStore, sync_cases  # noqa: E402

PDF_DIR = ROOT.parent / "public" / "erp-pdfs"
PDF_DIR.mkdir(parents=True, exist_ok=True)
SNAPSHOT_FILE = PDF_DIR / "erp_snapshot.json"

_BENCH_MAP = {
    "JBP": "Jabalpur Bench",
    "IND": "Indore Bench",
    "GWL": "Gwalior Bench",
}
_STAGE_MAP = {
    "M": "Motion Hearing (M)",
    "F": "Final Hearing (F)",
    "D": "Disposed (D)",
    "L": "Special / Lok Adalat (L)",
    "S": "Special Roster (S)",
}
_VS = re.compile(r"\s+(?:vs\.?|v/s|versus|v\.?)\s+", re.I)


def _bench_from_case(case_no: str) -> str:
    prefix = (case_no or "").split("/")[0].upper()
    return _BENCH_MAP.get(prefix, "MP High Court")


def _stage_label(code: str) -> str:
    return _STAGE_MAP.get((code or "").upper(), code or "Pending")


def _opposing_party(party: str) -> str:
    parts = _VS.split(" ".join((party or "").split()), maxsplit=1)
    return parts[1] if len(parts) == 2 and parts[1] else party


def main() -> int:
    try:
        req = json.loads(sys.stdin.read() or "{}")
    except Exception:
        print(json.dumps({
            "ok": False, "mode": "error", "code": "INVALID_INPUT",
            "message": "Invalid bridge input.", "erpUrl": "",
        }))
        return 0

    erp_url = (req.get("erpUrl") or "https://erp.mphc.gov.in/login").strip()
    email = (req.get("userId") or "").strip()
    password = req.get("password") or ""
    sync_opts = req.get("syncOptions") or {}
    raw_max = req.get("maxCases")
    max_cases = 0 if raw_max is None else int(raw_max)
    is_bg_refresh = bool(req.get("bgRefresh"))

    if not email or not password:
        print(json.dumps({
            "ok": False, "mode": "error", "code": "INVALID_INPUT",
            "message": "Enter both ERP email and password.", "erpUrl": erp_url,
        }))
        return 0

    now_iso = datetime.now().isoformat()

    # Fast path (~2-3s): verify real credentials against erp.mphc.gov.in,
    # return cached snapshot immediately, and refresh metadata in the background.
    if not is_bg_refresh and SNAPSHOT_FILE.exists():
        try:
            snap = json.loads(SNAPSHOT_FILE.read_text(encoding="utf-8"))
            if snap.get("userId", "").lower() == email.lower() and snap.get("matters"):
                with ErpClient(ErpConfig(), email, password):
                    pass  # verifies real login (~2s) without waiting for 15 paged requests
                # Trigger silent background refresh so snapshot stays current
                bg_req = json.dumps({
                    "erpUrl": erp_url,
                    "userId": email,
                    "password": password,
                    "syncOptions": sync_opts,
                    "maxCases": 0,
                    "bgRefresh": True,
                })
                proc = subprocess.Popen(
                    [sys.executable, str(Path(__file__).resolve())],
                    stdin=subprocess.PIPE,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    start_new_session=True,
                )
                if proc.stdin:
                    proc.stdin.write(bg_req.encode("utf-8"))
                    proc.stdin.close()
                snap["syncedAt"] = now_iso
                snap["message"] = (
                    f"Signed in to erp.mphc.gov.in — {len(snap['matters'])} matters, "
                    f"{len(snap.get('causeList', []))} confirmed E-Cause List entries, "
                    f"{len(snap.get('documents', []))} cached PDFs."
                )
                print(json.dumps(snap))
                return 0
        except LoginFailed:
            print(json.dumps({
                "ok": False, "mode": "error", "code": "AUTH_FAILED",
                "message": "erp.mphc.gov.in rejected that email or password.", "erpUrl": erp_url,
            }))
            return 0
        except ErpError as exc:
            print(json.dumps({
                "ok": False, "mode": "error", "code": "UNREACHABLE",
                "message": f"MPHC ERP error ({type(exc).__name__}). Ensure you are on an Indian network.",
                "erpUrl": erp_url,
            }))
            return 0
        except Exception:
            pass  # fall through to full fetch if snapshot is corrupt

    try:
        with ErpClient(ErpConfig(), email, password) as client:
            cases = list(client.iter_my_cases("A"))

            cl_items = []
            if sync_opts.get("syncHearings", True):
                today = date.today()
                for offset in (0, 1, 2):
                    d = today + timedelta(days=offset)
                    for item in client.cause_list(d):
                        cl_items.append({
                            "id": f"cl-{item.fil_no}-{item.board_date.isoformat()}",
                            "serialNo": str(item.serial),
                            "caseNumber": item.case_no,
                            "caseTitle": item.case_no,
                            "court": "High Court of Madhya Pradesh",
                            "bench": item.judge or _bench_from_case(item.case_no),
                            "hearingDate": item.board_date.isoformat(),
                            "stage": _stage_label(item.mainhead),
                            "hasNewOrder": False,
                            "filNo": item.fil_no,
                        })

            if sync_opts.get("syncDocuments", True) and max_cases > 0:
                cl_fils = {i["filNo"] for i in cl_items}
                prioritized = (
                    [c for c in cases if c.fil_no in cl_fils]
                    + [c for c in cases if c.mainhead == "F" and c.fil_no not in cl_fils]
                    + [c for c in cases if c.fil_no not in cl_fils and c.mainhead != "F"]
                )[:max_cases]
                store = DirStore(PDF_DIR)
                sync_cases(client, store, prioritized, parts=("OS",))

    except LoginFailed:
        print(json.dumps({
            "ok": False, "mode": "error", "code": "AUTH_FAILED",
            "message": "erp.mphc.gov.in rejected that email or password.", "erpUrl": erp_url,
        }))
        return 0
    except ErpError as exc:
        print(json.dumps({
            "ok": False, "mode": "error", "code": "UNREACHABLE",
            "message": f"MPHC ERP error ({type(exc).__name__}). Ensure you are on an Indian network.",
            "erpUrl": erp_url,
        }))
        return 0

    # Read all downloaded PDFs from case_docs_index.json (all tabs) + index.json fallback
    case_docs_path = PDF_DIR / "case_docs_index.json"
    case_docs_map = json.loads(case_docs_path.read_text(encoding="utf-8")) if case_docs_path.exists() else {}
    index_path = PDF_DIR / "index.json"
    index = json.loads(index_path.read_text(encoding="utf-8")) if index_path.exists() else {}

    docs_by_fil: dict[str, list[dict]] = {}
    all_documents: list[dict] = []
    case_by_fil = {c.fil_no: c for c in cases}

    for fil_no, entries in case_docs_map.items():
        case_obj = case_by_fil.get(fil_no)
        case_no = case_obj.case_no if case_obj else (entries[0].get("case_no", fil_no) if entries else fil_no)
        matter_name = f"{case_no} — {case_obj.party[:120]}" if case_obj else case_no
        for e in entries:
            doc = {**e, "matter": matter_name}
            all_documents.append(doc)
            docs_by_fil.setdefault(fil_no, []).append(doc)

    for _url, meta in index.items():
        fil_no = meta.get("fil_no", "")
        if fil_no in case_docs_map:
            continue  # already loaded from full multi-tab index
        case_obj = case_by_fil.get(fil_no)
        case_no = meta.get("case_no") or (case_obj.case_no if case_obj else fil_no)
        matter_name = f"{case_no} — {case_obj.party[:120]}" if case_obj else case_no
        when = meta.get("date") or meta.get("label") or ""
        kind = meta.get("kind", "order")
        sha = meta.get("sha256", "")
        kb = round((meta.get("bytes") or 0) / 1024, 1)
        is_judgment = "FINAL" in (meta.get("label") or "").upper()
        doc = {
            "name": f"{case_no.replace('/', '_')}_{when}_{'Judgment' if is_judgment else 'Order'}.pdf",
            "matter": matter_name,
            "detail": f"Synced from erp.mphc.gov.in • {'Judgment' if is_judgment else 'Order Sheet'} ({kind}) • {when}",
            "tone": "warm" if is_judgment else "accent",
            "size": f"{kb} KB",
            "sourceUrl": f"/erp-pdfs/{sha}.pdf",
            "docKind": "order-sheet",
        }
        all_documents.append(doc)
        docs_by_fil.setdefault(fil_no, []).append(doc)

    cl_by_fil = {i["filNo"]: i for i in cl_items}
    matters = []
    my_cases = []
    case_updates = []

    for c in cases:
        matter_name = f"{c.case_no} — {c.party[:120]}"
        bench = _bench_from_case(c.case_no)
        confirmed = cl_by_fil.get(c.fil_no)
        next_dt = confirmed["hearingDate"] if confirmed else (c.next_date.isoformat() if c.next_date else "Awaiting date")
        stage = _stage_label(c.mainhead)

        matters.append({
            "caseNumber": c.case_no,
            "matterName": matter_name,
            "court": "High Court of Madhya Pradesh",
            "bench": bench,
            "nextHearingDate": next_dt,
            "stage": stage,
            "opposingParty": _opposing_party(c.party),
            "assignedRole": "Advocate on Record",
            "sourceUrl": erp_url,
            "lastSyncedAt": now_iso,
        })

        case_docs = docs_by_fil.get(c.fil_no, [])
        my_cases.append({
            "id": f"erp-{c.fil_no}",
            "caseNumber": c.case_no,
            "matterName": matter_name,
            "court": "High Court of Madhya Pradesh",
            "bench": bench,
            "nextHearingDate": next_dt,
            "stage": stage,
            "opposingParty": _opposing_party(c.party),
            "assignedRole": "Advocate on Record",
            "sourceUrl": erp_url,
            "lastSyncedAt": now_iso,
            "documents": case_docs,
        })

        if confirmed:
            case_updates.append({
                "id": f"upd-cl-{c.fil_no}",
                "caseNumber": c.case_no,
                "matterName": matter_name,
                "bench": confirmed["bench"],
                "updateType": "listing",
                "title": f"Confirmed on E-Cause List (Serial #{confirmed['serialNo']})",
                "detail": f"Listed on {confirmed['hearingDate']} before {confirmed['bench']} ({stage})",
                "hearingDate": confirmed["hearingDate"],
                "hearingStatement": f"Confirmed E-Cause List · Serial #{confirmed['serialNo']}",
                "timestamp": now_iso,
                "pdfName": case_docs[0]["name"] if case_docs else None,
            })
        elif c.next_date and c.next_date >= date.today():
            case_updates.append({
                "id": f"upd-next-{c.fil_no}",
                "caseNumber": c.case_no,
                "matterName": matter_name,
                "bench": bench,
                "updateType": "hearing",
                "title": f"Upcoming Tentative Hearing ({next_dt})",
                "detail": f"Stage: {stage} • Tentative listing from ERP My Cases (E-Cause List confirms 1–2 days prior).",
                "hearingDate": next_dt,
                "hearingStatement": f"Tentative next date: {next_dt}",
                "timestamp": now_iso,
                "pdfName": case_docs[0]["name"] if case_docs else None,
            })
        elif case_docs:
            latest_doc = case_docs[0]
            case_updates.append({
                "id": f"upd-doc-{c.fil_no}",
                "caseNumber": c.case_no,
                "matterName": matter_name,
                "bench": bench,
                "updateType": "order",
                "title": f"Order Sheet Synced ({len(case_docs)} PDFs)",
                "detail": latest_doc["detail"],
                "hearingDate": next_dt if next_dt != "Awaiting date" else None,
                "hearingStatement": f"Stage: {stage}",
                "timestamp": now_iso,
                "pdfName": latest_doc["name"],
            })

    # Put confirmed E-Cause List entries first, then upcoming hearings chronologically
    case_updates.sort(
        key=lambda u: (
            0 if u["updateType"] == "listing" else (1 if u["updateType"] == "hearing" else 2),
            u.get("hearingDate") or "9999-99-99",
        )
    )

    # Clean internal filNo before returning
    clean_cl = [{k: v for k, v in item.items() if k != "filNo"} for item in cl_items]

    response_payload = {
        "ok": True,
        "mode": "live",
        "message": (
            f"Connected to erp.mphc.gov.in — {len(matters)} matters, "
            f"{len(clean_cl)} confirmed E-Cause List entries (next 2 days), "
            f"{len(all_documents)} order PDFs ready."
        ),
        "erpUrl": erp_url,
        "userId": email,
        "syncedAt": now_iso,
        "matters": matters,
        "documents": all_documents,
        "causeList": clean_cl,
        "myCases": my_cases,
        "caseUpdates": case_updates,
        "stats": {
            "mattersCount": len(matters),
            "documentsCount": len(all_documents),
            "hearingsCount": len(clean_cl) or sum(1 for c in cases if c.next_date),
        },
    }
    try:
        SNAPSHOT_FILE.write_text(json.dumps(response_payload), encoding="utf-8")
    except Exception:
        pass
    print(json.dumps(response_payload))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
