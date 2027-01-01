# email-validation.org for AdonisJS

Checks that an email address can receive mail, with the [email-validation.org](https://email-validation.org/) API, as
a rule of [VineJS](https://vinejs.dev/), the validator [AdonisJS](https://adonisjs.com/) ships with
(`request.validateUsing()`). It works the same in any app that uses VineJS 3 or 4.

```ts
// app/validators/rules/deliverable_email.ts
import vine from '@vinejs/vine'
import { deliverableEmail } from '@email-validation/adonisjs'

export const deliverable = vine.createRule(...deliverableEmail())
```

```ts
// app/validators/user.ts
import vine from '@vinejs/vine'
import { deliverable } from '#validators/rules/deliverable_email'

export const signupValidator = vine.create({
  email: vine.string().email().use(deliverable()),
})

// in a controller: const payload = await request.validateUsing(signupValidator)
```

`vine.create()` is VineJS 4.2 or later (AdonisJS 7 installs VineJS 4); on an older VineJS, write
`vine.compile(vine.object({ email: … }))`, which does the same.

- **Blocks only a definite `invalid` by default** (`stopStatuses` to refuse more, `[]` to refuse nothing).
- **Fails open:** if our API is slow, down, out of credits or rate limited, or the key is wrong, the value passes and
  one warning line (codes and request ids only) is logged. `failOpen: false` refuses it instead.
- **One request per address:** the rule remembers its answers for ten minutes (500 addresses at most), checks of the
  same address at the same time share one request, and nothing is ever retried. Make the rule once (a module, as
  above), not per request.

ESM with TypeScript types. The only dependency is our JavaScript SDK (`@email-validation/sdk`, one attempt per check,
the key only to our two hosts, redirects never followed); `@vinejs/vine` (3 or 4) is a peer and is never imported:
`deliverableEmail()` returns the two arguments of your own `vine.createRule()`. Node.js 24 or newer (the SDK's
`engines`, and what AdonisJS 7 asks for).

**Tested with:** VineJS 4.4.0 and 3.0.1, TypeScript 7.0.2, on Node.js 24.22.3. On 2026-12-05 an earlier version installed with `npm install` next to VineJS 4.4.0 (and, in a second folder, 3.0.1) from npm (npm installed the SDK 1.1.0 from npm),
and the rule refused `no_mailbox@sandbox.email-validation.org` with VineJS's own error and passed
`accepted@sandbox.email-validation.org` (our API: a local stand-in). Setup guide: https://email-validation.org/docs/guides/adonisjs/. Not yet tried in a real production app.

**Platform docs read on 2026-12-05:** AdonisJS's [Validation](https://docs.adonisjs.com/guides/basics/validation)
guide (VineJS validators in `app/validators/`, imported as `#validators/…`; `request.validateUsing()`; a JSON request
gets a 422 with an `errors` array, a form gets its errors flashed and a redirect back; global messages in
`start/validator.ts`, made with `node ace make:preload validator`), its
[Installation](https://docs.adonisjs.com/guides/getting-started/installation) page (Node.js 24 or newer; AdonisJS 7)
and [Configuration](https://docs.adonisjs.com/configuration) page (`.env` files, declared in `start/env.ts` with
`Env.schema`, read with `env.get()`); VineJS's [Custom rules](https://vinejs.dev/docs/extend/custom_rules) (`vine.createRule()`,
used with `.use()`; a field stops at its first error by default) and
[Custom error messages](https://vinejs.dev/docs/custom_error_messages) (`vine.messagesProvider = new
SimpleMessagesProvider(…)`). VineJS 4.4.0 is the latest release (its own declarations: `createRule(validator, { name,
implicit, isAsync })`, and `vine.compile()` marked deprecated in favour of `vine.create()`); AdonisJS 7.7.2 asks for
VineJS 4.

## Install

1. Create an API key on the [API keys page](https://email-validation.org/app/api-keys/) (the default permission
   **Validate addresses** is enough; a daily credit cap is wise). Put it in your app's `.env` as `EV_API_KEY` and
   declare it in `start/env.ts` as `EV_API_KEY: Env.schema.string.optional()`: without `.optional()` your app does not
   start when the key is missing. Without a key the app runs, nothing is checked, every address passes (with
   `failOpen: false` it is refused), and one warning line says so. The rule reads `process.env.EV_API_KEY` by default
   (AdonisJS copies the values of its `.env` files into `process.env`); to read it through AdonisJS's env service
   instead, pass `apiKey: () => env.get('EV_API_KEY')` (with `import env from '#start/env'`).
2. Install it (npm installs our SDK, its one dependency, from npm; your app already has VineJS):

   ```bash
   npm install @email-validation/adonisjs
   ```

## The rule

`deliverableEmail(options)` returns `[validator, { isAsync: true, implicit: false }]`, to spread into
`vine.createRule()`. Use the rule it makes on a string field, after `email()`:

- VineJS skips the rule for a missing optional field (`.optional()`, `.nullable()`), and, because fields bail on their
  first error by default, for a value `email()` (or any earlier rule) refused: those cost nothing. The rule checks this
  itself too, so a field with `.bail(false)` sends nothing for such a value either.
- A refusal is VineJS's own error, so AdonisJS answers it as any other validation error (a 422 with the errors as
  JSON, or the flashed errors of a form):

  ```json
  { "errors": [ { "message": "This address cannot receive email. Please check it for typos.",
      "rule": "deliverableEmail", "field": "email",
      "meta": { "code": "email_invalid", "status": "invalid", "reason": "no_mailbox", "didYouMean": null, "requestId": "req_…" } } ] }
  ```

- The sentence goes through your messages provider: a `deliverableEmail` key (or `email.deliverableEmail` for one
  field) replaces it, with `{{ field }}` and any `meta` key (`{{ code }}`, `{{ status }}`) filled in (VineJS writes a
  null as "null", so leave `{{ didYouMean }}` out: it is null when there is no suggestion):

  ```ts
  // start/validator.ts
  vine.messagesProvider = new SimpleMessagesProvider({
    deliverableEmail: 'The {{ field }} cannot receive mail',
  })
  ```

  `messages` (below) sets a sentence per status instead.
- `vine.validate()`, the `validate()` of a `vine.create()`d (or `vine.compile()`d) validator and `request.validateUsing()` are all async, so
  nothing else is needed.

## Options

A mistake throws a `TypeError` when the rule is made, naming the option, never its value.

| Option          | Default                     | Meaning                                                                        |
| --------------- | --------------------------- | ------------------------------------------------------------------------------ |
| `apiKey`        | `EV_API_KEY`                | Your secret key, or a function that returns it (read on each check).           |
| `baseUrl`       | `EV_BASE_URL`, else the US  | `US_BASE_URL` or `EU_BASE_URL` (EU data residency, the same key). `EV_BASE_URL` is read from `process.env` only: when the key comes from another place, pass `baseUrl: EU_BASE_URL` beside `apiKey` for the EU. An `EV_BASE_URL` that is set but empty or blank sends nothing (`base_url_empty`, and `failOpen` decides), never the US default. |
| `stopStatuses`  | `['invalid']`               | The statuses that refuse: `valid`, `invalid`, `catch_all`, `unknown`, `disposable`. |
| `failOpen`      | `true`                      | `false`: a check that cannot be made refuses (`email_unavailable`).            |
| `timeout`       | `5`                         | Seconds our API may spend on the check, 5 to 15.                               |
| `clientTimeout` | `8` (or `timeout` + 3)      | Seconds to wait for our whole answer, above 0, at most 60.                     |
| `messages`      | `MESSAGES`                  | Replaces the sentence of a refusal, by status or `unavailable`.                |
| `logger`        | `console`                   | Where warning lines go (anything with `warn()`, e.g. AdonisJS's `logger`), or `false`. |
| `fetch`         | the global `fetch`          | A proxy, or a test's stub; used as it is.                                      |

An `unknown` our side could not finish (reason `timeout` or `internal_error`) never refuses, even with `unknown` in
`stopStatuses`. A 429 or 503 pauses the checks for its `Retry-After` (30 s without one, 300 s at most); values meanwhile
pass (or are refused, with `failOpen: false`).

**Privacy:** our warning lines hold codes and request ids, never the address or the key. `didYouMean` is an address
(the suggested correction of the visitor's own typo): it reaches the visitor in the 422, so do not log errors whole.

## Licence

MIT: see [LICENSE](LICENSE) (copyright Email Validation LLC).
