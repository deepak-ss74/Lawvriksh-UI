"""Live end-to-end check against the real ERP, with the advocate's own login. Not part of pytest.

    ERP_mail=... ERP_password=... python live_check.py [store_folder] [max_cases]

Reads credentials from the environment (or the repo's .env through python-dotenv if installed), never prints them,
and uses a folder you choose for the downloaded PDFs. Polite by design: one sign-in, 2 s between requests.
"""

import os
import sys
import time
from collections import Counter
from datetime import date
from pathlib import Path

from app.services.scraper.erp_scraper import ErpClient, ErpConfig
from app.services.scraper.erp_scraper.sync import DirStore, sync_cases

try:
    from dotenv import dotenv_values
    env = {**dotenv_values(Path(__file__).resolve().parents[4] / ".env"), **os.environ}
except ImportError:
    env = dict(os.environ)
EMAIL, PASSWORD = env.get("ERP_mail"), env.get("ERP_password")
assert EMAIL and PASSWORD, "set ERP_mail and ERP_password"
STORE = Path(sys.argv[1] if len(sys.argv) > 1 else "erp_live_store")
MAX_CASES = int(sys.argv[2]) if len(sys.argv) > 2 else 3
T0 = time.time()


def say(msg):
    print(f"[{time.time() - T0:6.0f}s] {msg}", flush=True)


with ErpClient(ErpConfig(), EMAIL, PASSWORD) as erp:
    say("signed in")
    cases = list(erp.iter_my_cases("A"))
    ids = [c.fil_no for c in cases]
    say(f"My Cases (All): {len(cases)} matters, {len(set(ids))} distinct filing numbers, {erp.requests_made} requests so far")
    say(f"   by stage: {dict(Counter(c.mainhead for c in cases))} | with a next date: {sum(1 for c in cases if c.next_date)}")
    listed = erp.cause_list(date(2026, 11, 23))
    say(f"cause list 23 Nov: {[(i.serial, i.case_no) for i in listed]}")

    pick = [c for c in cases if c.mainhead == "F"][:1] + [c for c in cases if c.fil_no in {i.fil_no for i in listed}][:1]
    pick += [c for c in cases if c not in pick][: max(0, MAX_CASES - len(pick))]
    say(f"syncing {len(pick)} case(s): {[c.case_no for c in pick]}")
    store = DirStore(STORE)
    rep = sync_cases(erp, store, pick, parts=("OS",))
    say(f"run 1: read {rep.cases_read}/{rep.cases_seen} cases, {rep.documents_new} new documents, "
        f"{rep.documents_already_held} already held, not synced: {rep.not_synced}, stopped: {rep.stopped}")
    for case_no, day, first, last in rep.common_orders:
        say(f"   common order in {case_no} dated {day}: serials {first}-{last}")
        hit = [i.case_no for i in listed if first <= i.serial <= last] if day == date(2026, 11, 23) else []
        say(f"   cases on the 23 Nov board inside that range: {hit}")
    rep2 = sync_cases(erp, DirStore(STORE), pick, parts=("OS",))
    say(f"run 2 (idempotency): {rep2.documents_new} new, {rep2.documents_already_held} already held, "
        f"not synced: {rep2.not_synced}, stopped: {rep2.stopped}")
    say(f"total requests: {erp.requests_made}")
say("signed out")
