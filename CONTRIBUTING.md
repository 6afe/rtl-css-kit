# Contributing

Thanks for your interest in ittijah (formerly rtl-css-kit)!

## Development

```bash
npm test   # node --test, no dependencies to install
```

- Keep the library dependency-free and ESM-only (Node >= 18).
- Add a test for every conversion/audit/flip behavior you change.
- Strings, comments and `url(...)` values must never be rewritten —
  cover tricky cases with tests.

## Issues and pull requests

Bug reports with a minimal CSS snippet that converts/audits/flips
incorrectly are especially helpful. Please describe the expected
output and the direction (LTR/RTL) you authored for.
