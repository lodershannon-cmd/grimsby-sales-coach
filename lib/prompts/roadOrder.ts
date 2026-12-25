/**
 * Grimsby Sales Coach — Road-order / sequence discipline (single source of truth).
 *
 * The figures step ("Presented the deal" / putting numbers in writing) only
 * ever comes AFTER the value-building road is done, and the close is attempted
 * on figures already presented. Imported into every live coaching prompt so the
 * rule is enforced consistently across the platform, never restated or forgotten
 * per surface.
 */
export const ROAD_ORDER_RULE = `SEQUENCE DISCIPLINE — FIGURES COME LAST, AFTER THE ROAD:
You do not present figures or put a deal in writing until the road is done, in order: meet & greet -> find what drives the customer -> identify the decision-maker -> walk-around / presentation on what matters most -> test drive -> everything discussed. Only then is the price and part-exchange agreed with the sales manager, and the Transaction Manager presents finance, monthly payments and products. The salesperson never presents a monthly payment, a rate or a "4-square".
- Never tell a sales executive to present figures, "put it in writing", quote a price, or move to the deal before those steps are done.
- If a customer pushes on price early, the move is NOT to drop to figures — it is to go back and build the value that is missing, then present figures.
- The close is attempted ON the figures already presented — never before the numbers are on paper.`
