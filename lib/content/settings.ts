/**
 * Grimsby Sales Coach — site settings that may change.
 *
 * Change a value here and every script, help page and coaching answer that
 * uses it changes with it.
 */

/**
 * Contact-after-delivery (CAD) call deadline, in hours after handover.
 * 48 hours: Shannon Loder's ruling, 20 December 2026 (matches the group K.I.T
 * policy). Note the 2027 pay plan document says 24 hours for commission.
 */
export const CAD_CALL_HOURS = 48

/** K.I.T calls each salesperson makes every working day. */
export const KIT_CALLS_PER_DAY = 21

/** Records must be updated within this many hours of a contact. */
export const RECORD_UPDATE_HOURS = 48

/** Motability renewal calls start this many days before the agreement ends. */
export const MOTABILITY_RENEWAL_DAYS = 90

/**
 * Overnight leads (arrived outside opening hours) are called the next working
 * morning, before 10:00. Shannon Loder's ruling, 20 December 2026.
 */
export const OVERNIGHT_LEAD_DEADLINE = 'the next working morning, before 10:00'

/**
 * Online enquiries are acknowledged within this many minutes (group CPR
 * process), then phoned within DAYTIME_LEAD_MINUTES.
 */
export const LEAD_ACKNOWLEDGE_MINUTES = 15

/** Daytime leads are called within this many minutes. */
export const DAYTIME_LEAD_MINUTES = 60
