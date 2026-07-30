# Errors

## [ERR-20260730-001] Sites deployment status request

**Logged**: 2026-07-30T01:40:30Z
**Priority**: low
**Status**: resolved
**Area**: infra

### Summary
A deployment polling request used a truncated saved-version ID.

### Error
`Invalid Sites version id`

### Context
The deployment was still active. Reusing the exact version ID returned by the saved version call restored polling.

### Suggested Fix
Copy opaque Sites identifiers directly from the immediately preceding connector response.

