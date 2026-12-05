from dataclasses import dataclass


@dataclass(frozen=True)
class ErpConfig:
    base_url: str = "https://erp.mphc.gov.in"
    # Says plainly what this is. Do not change it to look like a browser.
    user_agent: str = "Lawvriksh-ERP-Connector/0.1 (read-only; acting for the signed-in advocate)"
    timeout_s: float = 120.0          # the ERP took 38 s for a page at its slowest on 24 Nov
    min_gap_s: float = 2.0            # minimum pause between any two requests (the server reset a faster burst)
    retry_waits_s: tuple = (8.0, 25.0)  # waits before the 2nd and 3rd try; only transport errors are retried
    page_size: int = 50               # rows per My Cases page (the site's own table uses 15; 50 was accepted)
