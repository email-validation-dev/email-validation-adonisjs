import { type EmailRuleOptions, type Status } from './core.ts';
/** The rule's name: the `rule` of a refusal in VineJS's errors, and its key in a messages provider. */
export declare const VINE_RULE_NAME = "deliverableEmail";
/** The `meta` of a refusal (VineJS's SimpleErrorReporter puts it on the error; AdonisJS sends it in a JSON 422). */
export interface DeliverableEmailMeta {
    [key: string]: unknown;
    /** `email_<status>`, or `email_unavailable` (a check that could not be made, with `failOpen: false`). */
    code: string;
    /** Our status, or null when there is no result. */
    status: Status | null;
    /** Our reason (e.g. `no_mailbox`), or null. */
    reason: string | null;
    /** The API's suggested correction of a likely typo, or null: an address, so personal data. */
    didYouMean: string | null;
    /** Our API's request id, or null. */
    requestId: string | null;
}
/** The part of VineJS's field context the rule uses (VineJS passes it as the validator's third argument). */
export interface VineFieldLike {
    /** False once an earlier rule of the field has reported an error. */
    readonly isValid: boolean;
    report(message: string, rule: string, field: VineFieldLike, meta?: Record<string, unknown>): void;
}
/** The validator: VineJS calls it with the field's value, the rule's options (none) and the field context. */
export type DeliverableEmailValidator = (value: unknown, options: unknown, field: VineFieldLike) => Promise<void>;
/** The rule's metaData for `vine.createRule()`. */
export interface DeliverableEmailRuleMeta {
    /** The rule's name in VineJS 4's own errors (VineJS 3 ignores it). */
    readonly name: string;
    readonly isAsync: true;
    readonly implicit: false;
}
/** The two arguments of `vine.createRule()`, to spread into it. */
export type DeliverableEmailRule = readonly [DeliverableEmailValidator, DeliverableEmailRuleMeta];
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
export declare function deliverableEmail(options?: EmailRuleOptions): DeliverableEmailRule;
