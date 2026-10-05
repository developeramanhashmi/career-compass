# Safe database health diagnostics

## Scope
- Change only the backend database health route and add a focused backend test.
- Preserve the existing HTTP 503 status and `{"detail":"Database connection unavailable"}` response.
- Do not change deployment settings, environment variables, migrations, schema, crawler, frontend, or authentication.

## Implementation
- Add one structured error log when SQLAlchemy raises during `SELECT 1`.
- Log only allowlisted metadata: event name, exception class, driver exception class, SQLSTATE/error code when exposed as a discrete attribute, and a conservative failure category derived from exception/code types.
- Never stringify or serialize the exception, statement, parameters, connection URL, host, username, password, or tokens.
- Add tests that inject a failing database session, assert the unchanged generic 503 response, and inspect captured logging fields to ensure sensitive connection details are absent.

## Verification
- Run the focused health-route tests and the backend test suite.
- Confirm no frontend or database changes were made.
