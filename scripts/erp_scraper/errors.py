class ErpError(RuntimeError):
    """Base class. Messages never contain credentials, cookies or page bodies."""


class LoginFailed(ErpError):
    """The ERP did not accept the sign-in. Do not retry automatically: repeated failures can lock the account."""


class LoginPageChanged(ErpError):
    """The login page no longer looks the way this client expects. Stop and review; do not guess."""


class SessionExpired(ErpError):
    """The ERP sent us back to the login page. Sign in again once; if it repeats, stop."""


class Blocked(ErpError):
    """The server pushed back (429, 403, or repeated dropped connections). Stop for this account and tell the lawyer."""


class WriteEndpointError(ErpError):
    """Something tried to call an address that is not on the read-only list."""


class BadDocument(ErpError):
    """A document address did not return a whole PDF. Reported per file; it does not stop the run."""
