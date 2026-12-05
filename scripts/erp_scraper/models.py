from dataclasses import dataclass
from datetime import date
from typing import Optional


@dataclass(frozen=True)
class CaseRef:
    fil_no: str                  # the ERP's internal filing number, the key for opening a case
    case_no: str                 # as shown, for example "IND/MA/08885/2026" (bench / type / number / year)
    party: str
    mainhead: str                # M motion, F final (D when listing disposed matters)
    next_date: Optional[date]    # the "tentative" next listing date


@dataclass(frozen=True)
class CauseListItem:
    board_date: date
    judge: str
    serial: int                  # the case's serial number on that day's board
    case_no: str
    fil_no: str
    codes: tuple                 # (jud1..jud5) bench codes the ERP wants echoed back
    mainhead: str


@dataclass(frozen=True)
class DocLink:
    url: str
    doc_id: str
    kind: str                    # "order" (uploaded order sheet), "scanned_order", "paperbook"
    label: str                   # the date text for orders, the document name for paper-book rows
    date: Optional[date]
    page: Optional[int]          # first page in the combined record, where the ERP gives one


@dataclass(frozen=True)
class CommonOrderScope:
    first: int
    last: int
    board_date: Optional[date]

    def covers(self, serial: int) -> bool:
        return self.first <= serial <= self.last


@dataclass(frozen=True)
class AdvocateProfile:
    """What the ERP's profile page says about the signed-in advocate.

    Deliberately NOT read at all: caste, father's and mother's names, the photo and every uploaded certificate.
    Date of birth, gender and the residence address are read only when asked for (`include_sensitive=True`), because
    most products do not need them; collect them only with a stated purpose and the lawyer's consent.
    """
    bar_council: str
    enrolment_no: str
    enrolment_date: Optional[date]
    full_name: str
    email: str
    mobile: str
    associations: tuple            # ((association, joined on, registration no), ...)
    name_in_cause_list: str
    languages: tuple
    specialization: str
    is_senior: bool
    senior_notification_no: str
    senior_notification_date: Optional[date]
    office_address: str
    office_pincode: str
    office_state: str
    office_district: str
    sensitive: Optional[dict] = None   # date_of_birth, gender, residence_* ; None unless requested


@dataclass(frozen=True)
class EFiling:
    """One row of the e-filing lists. The ERP's Continue, Delete and Action buttons are never read."""
    petitioner: str
    respondent: str
    case_type: str
    filed_on: Optional[date]
    efiling_no: str              # "440750/2026"; empty for an incomplete filing
    pdf_url: str                 # the filed petition, only on the completed list


@dataclass(frozen=True)
class Clerk:
    """A clerk registered under the advocate. Only what is needed to know who they are; the ERP also shows the
    clerk's father's name and address, which are deliberately not read."""
    name: str
    mobile: str
    email: str
