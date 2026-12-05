"""The only addresses, and the only methods, this connector may use.

The ERP's own pages also contain write operations (add, delete, save, update and merge documents, edit references,
allot senior advocates, and saving the profile). Those are listed in WRITE_SEEN so a test proves they stay blocked.
The check is an allow-list of (address, method): anything not listed is refused, whatever it is called. The same
address can be a read with GET and a write with POST (the profile form), so the method matters.
"""

import re

from .errors import WriteEndpointError

LOGIN = "/login"
LOGOUT = "/logout"
PROFILE = "/advocate/form"      # GET shows the profile; POST saves it, which this client must never do

# address -> the only methods allowed on it
ALLOWED = {
    LOGIN: {"GET", "POST"},                          # sign-in is the one POST that is not a read; only login() uses it
    LOGOUT: {"GET"},
    PROFILE: {"GET"},
    "/MyPending": {"GET"},                           # page fetched only for the CSRF token its scripts would send
    "/ecauselist-advocate": {"GET"},                 # same, for the cause list
    "/get_adv_pending_by_mainhead": {"GET"},         # High Court My Cases, paged JSON
    "/get_cl_records_advocate": {"POST"},            # cause list for a date
    "/ecauselist/getviewcasewise": {"POST"},         # open a case (sets the session's current case)
    "/ecauselist/getpart": {"POST"},                 # one tab of the current case (OS, A, B, R, X, V, L, REF)
    "/get_doc": {"POST"},                            # paper-book index of a case, JSON
    "/ecauselist/get_office_report": {"POST"},       # office report of a case (not exercised live yet)
    "/hccopying/application/myfeedbacklist_dttable": {"POST"},   # status of the advocate's copy requests (paged JSON)
    "/list-e-filing": {"GET"},                       # completed e-filings (table in the page)
    "/inc-e-filing": {"GET"},                        # incomplete e-filings (table in the page)
    "/hccopying/application/myfeedbacklist": {"GET"},     # same
    "/mention-memo/advocate-report": {"GET", "POST"},      # GET shows the form; POST runs the report
    "/myclerk": {"GET"},                             # the advocate's registered clerks (table in the page)
    "/inspection/records": {"GET"},                  # inspection records (table or "No Records Available")
}
PAGES = {"/MyPending", "/ecauselist-advocate"}

# GET prefixes for document files (order sheets and paper-book PDFs).
FILE_PREFIXES = ("/highcourt/judgement_order/", "/highcourt/digi_data/")

# Seen on the ERP's own pages on 24 Nov 2026. Never to be called.
WRITE_SEEN = (
    "/ecauselist/add_document", "/ecauselist/delete_document", "/ecauselist/delete_document_main",
    "/ecauselist/delete_petition", "/ecauselist/merge_petition", "/ecauselist/edit_reference_details",
    "/ecauselist/edit_reference_details_m", "/ecauselist/save_reference", "/ecauselist/saveview",
    "/ecauselist/update_document", "/ecauselist/update_document_main", "/ecauselist/delete_alloted_sa",
    "/ecauselist/save_alloted_sa", "/mention-memo", "/mention-memo/save-request", "/advocate/hccopying",
    "/e-filing", "/inspection", "/add_clerk", "/remove_clerk", "/del-inc-efiling", "/passwordReset",
    "/user/update-mobile", "/feedback",
)

_WRITE_WORDS = re.compile(r"add|delete|save|update|merge|edit|insert|remove|apply|submit|upload|allot|create", re.I)


def assert_read_only(path: str, method: str = "GET") -> None:
    path = "/" + path.split("?")[0].lstrip("/")
    method = method.upper()
    if method in ALLOWED.get(path, ()):
        return
    if method == "GET" and path.startswith(FILE_PREFIXES):
        return
    if path in ALLOWED:
        raise WriteEndpointError(f"refusing {method} {path}: only {sorted(ALLOWED[path])} is allowed there")
    why = "looks like a write" if _WRITE_WORDS.search(path) else "is not on the read-only list"
    raise WriteEndpointError(f"refusing {method} {path}: it {why}")
