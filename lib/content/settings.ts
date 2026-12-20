/**
 * Grimsby Sales Coach — site settings that may change.
 *
 * Change a value here and every script, help page and coaching answer that
 * uses it changes with it.
 */

/**
 * Contact-after-delivery (CAD) call deadline, in hours after handover.
 * 24 follows the 2027 sales executive pay plan (no CAD call within 24 hours,
 * tagged in Wildix, means no commission on that deal). The 2020 group K.I.T
 * policy appears to say 48 hours; awaiting Claire Appleby's confirmation.
 */
export const CAD_CALL_HOURS = 24

/** K.I.T calls each salesperson makes every working day. */
export const KIT_CALLS_PER_DAY = 21

/** Records must be updated within this many hours of a contact. */
export const RECORD_UPDATE_HOURS = 48

/** Motability renewal calls start this many days before the agreement ends. */
export const MOTABILITY_RENEWAL_DAYS = 90
