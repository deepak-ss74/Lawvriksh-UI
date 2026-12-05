"""TLS that stays ON.

erp.mphc.gov.in sends only its own certificate and leaves out the Sectigo intermediate that browsers fetch by
themselves, so Python fails with "unable to get local issuer certificate". bharat-courts switches verification off
for the same reason; we must not, because this client sends a password. Instead we add the one missing
intermediate (public, valid to March 2036, chains to a standard root; proven with `openssl verify` on 24 Nov 2026).

If the court changes its certificate issuer, this fails closed with a verification error, which is correct.
"""

import ssl
from pathlib import Path

import certifi

INTERMEDIATE = Path(__file__).parent / "data" / "sectigo_dv_r36.pem"


def ssl_context() -> ssl.SSLContext:
    ctx = ssl.create_default_context(cafile=certifi.where())
    ctx.load_verify_locations(cafile=str(INTERMEDIATE))
    return ctx
