// email-validation.org for AdonisJS: "this address can receive mail" as a VineJS rule (VineJS 3 and 4, the validator
// AdonisJS 6 and later ship), on the server.
//
//   import vine from '@vinejs/vine'
//   import { deliverableEmail } from '@email-validation/adonisjs'
//
//   export const deliverable = vine.createRule(...deliverableEmail())
//   export const signupValidator = vine.compile(
//     vine.object({ email: vine.string().email().use(deliverable()) }),
//   )
//
// `deliverableEmail()` gives the two arguments of VineJS's own `vine.createRule(validator, metaData)`: an async
// validator that sends one `POST /v1/validate` per address and reports VineJS's own error (`field.report()`, rule
// `deliverableEmail`, our facts as its `meta`) when the status is one you stop (only `invalid` by default), and
// `{ name: 'deliverableEmail', isAsync: true, implicit: false }`. VineJS itself is never imported: the rule works with the VineJS you have.
import { Checker, configure, optionsObject, refusalFor } from './core.js';
/** The rule's name: the `rule` of a refusal in VineJS's errors, and its key in a messages provider. */
export const VINE_RULE_NAME = 'deliverableEmail';
/**
 * A VineJS rule that the address can receive mail: `vine.createRule(...deliverableEmail(options))`, used as
 * `vine.string().email().use(deliverable())`.
 *
 * - Runs only on a value that is there (VineJS skips a rule for a missing optional field) and that every earlier rule
 *   of the field passed: after `email()`, a value that is not an address is never sent (no credit spent on it), also
 *   with `bail(false)`. A value not shaped like an address is never sent either.
 * - One check per address: the rule remembers each answer for ten minutes (500 addresses at most), and checks of the
 *   same address at the same time share one request. Make the rule once (module load), not per request.
 * - Refuses the statuses in `stopStatuses` (only `invalid` by default) with VineJS's own error: rule
 *   `deliverableEmail`, one of `MESSAGES` (or yours, or your messages provider's) and `meta`
 *   `{ code, status, reason, didYouMean, requestId }`. `didYouMean` is an address: do not log errors whole.
 * - Fails open: a check that cannot be made (our API slow, down, out of credits, rate limited, a wrong key) passes;
 *   with `failOpen: false` it refuses with `email_unavailable`.
 */
export function deliverableEmail(options) {
    const where = 'deliverableEmail';
    const checker = new Checker(configure(optionsObject(options, where), where));
    const cfg = checker.config;
    const validator = async (value, _options, field) => {
        // an earlier rule of this field refused the value (VineJS runs later rules too under bail(false)): nothing sent
        if (field?.isValid === false)
            return;
        const refusal = refusalFor(cfg, await checker.outcome(value));
        if (refusal === null)
            return;
        if (typeof field?.report !== 'function') {
            throw new TypeError(`${where}: use it through VineJS: vine.createRule(...deliverableEmail())`);
        }
        const meta = {
            code: refusal.code,
            status: refusal.status,
            reason: refusal.reason,
            didYouMean: refusal.didYouMean,
            requestId: refusal.requestId,
        };
        field.report(refusal.message, VINE_RULE_NAME, field, meta);
    };
    return Object.freeze([validator, Object.freeze({ name: VINE_RULE_NAME, isAsync: true, implicit: false })]);
}
