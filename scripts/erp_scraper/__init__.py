"""Read-only connector for the Madhya Pradesh High Court ERP (erp.mphc.gov.in).

Signs in as the advocate with their own email and password, lists their matters, and reads each case's order
sheets and paper-book documents. It never writes: only addresses in `endpoints.ALLOWED` can be called.

    from app.services.scraper.erp_scraper import ErpClient, ErpConfig
    with ErpClient(ErpConfig(), email, password) as erp:
        for case in erp.iter_my_cases():
            ...

Tested live on 24 Nov 2026. See README.md for what was verified and what was not.
"""

from .client import ErpClient
from .config import ErpConfig
from .errors import (BadDocument, Blocked, ErpError, LoginFailed, LoginPageChanged, SessionExpired, WriteEndpointError)
from .models import AdvocateProfile, CaseRef, CauseListItem, Clerk, CommonOrderScope, DocLink, EFiling
from .parsers import (cases_in_scope, parse_cause_list, parse_clerks, parse_common_order_scope, parse_copy_requests,
                      parse_doc_links, parse_efilings, parse_get_doc, parse_my_pending, parse_profile, parse_table)

__all__ = ["ErpClient", "ErpConfig", "ErpError", "LoginFailed", "LoginPageChanged", "SessionExpired", "Blocked",
           "WriteEndpointError", "BadDocument", "AdvocateProfile", "parse_profile", "CaseRef", "CauseListItem", "CommonOrderScope", "DocLink", "parse_my_pending",
           "parse_cause_list", "parse_doc_links", "parse_get_doc", "parse_common_order_scope", "cases_in_scope",
           "EFiling", "Clerk", "parse_efilings", "parse_clerks", "parse_copy_requests", "parse_table"]
