# Changelog

All notable changes to `@email-validation/adonisjs`. Semantic Versioning.

## [1.1.8] - 2027-01-01

- The instructions in the download now install the package from npm. No change in the code. Please update to
  1.1.8.

## [1.1.7] - 2026-12-31

- Built with the types of our JavaScript SDK 1.3.2. No change in the code.

## [1.1.6] - 2026-12-31

- Security fixes. Please update to 1.1.6.

## [1.1.5] - 2026-12-31

- Built with the types of our JavaScript SDK 1.3.1. No change in the code.

## [1.1.4] - 2026-12-28

- Built with the types of our JavaScript SDK 1.3.0. No change in the code.

## [1.1.3] - 2026-12-23

### Changed

- Without our API key one warning line is logged, not one for every address. Declare the key in `start/env.ts` as
  `Env.schema.string.optional()`, so your app starts without it.

## [1.1.2] - 2026-12-22

### Security

- Security fixes. Please update to 1.1.2.

## [1.1.1] - 2026-12-22

### Security

- Security fixes. Please update to 1.1.1.

## [1.1.0] - 2026-12-19

### Security

- Security fixes. Please update to 1.1.0. With an `EV_BASE_URL` that is set but empty or blank no check is made, and
  `failOpen` decides: unset it or give an endpoint. New `notChecked.why` value: `base_url_empty`.

## [1.0.0] - 2026-12-05

First version.

- `deliverableEmail()`: the two arguments of VineJS's `vine.createRule()` (VineJS 3 and 4, AdonisJS 6 and later): an
  async rule that checks the address can receive mail, used as `vine.string().email().use(deliverable())`. A refusal
  is VineJS's own error (rule `deliverableEmail`, our `{ code, status, reason, didYouMean, requestId }` as `meta`, the
  sentence through your messages provider); AdonisJS answers it as any validation error (a JSON 422, or errors
  flashed and a redirect back for a form).
- Only a definite `invalid` refused by default; never sent for a missing optional field or a value an earlier rule
  refused; fail open (never retried) with one warning line of codes and request ids; one request per address
  (ten-minute memo of 500, shared in-flight checks); a pause after a 429 or 503; our API through
  `@email-validation/sdk` (one attempt, the key only to our two hosts, no redirects).
