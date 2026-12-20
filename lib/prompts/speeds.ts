/**
 * Grimsby Sales Coach — SPEEDS needs-analysis explainer (single source of truth).
 *
 * SPEEDS is a needs-analysis method: a way to learn what matters most to a
 * customer and then present features as benefits, before/around the walk-around.
 * It is NOT a common acronym — most sales executives have never heard it. The
 * coach must therefore always introduce it as a SUGGESTION and teach it in full
 * (name it, spell out all six letters, explain the top-3 focus) and must NEVER
 * use the bare word as if the staff member already knows it.
 *
 * Imported into every prompt that can surface SPEEDS (Deal Check, live coach) so
 * the explain-in-full rule is enforced consistently and never restated or
 * forgotten per surface — the same pattern as ROAD_ORDER_RULE.
 *
 * The full worked definition (example features per letter) lives in the
 * knowledge pack (lib/knowledge/index.ts, sales-process) and is the canonical
 * teaching source. This rule is the short, always-on guardrail + the suggestion
 * wording.
 */
export const SPEEDS_RULE = `SPEEDS — NEEDS-ANALYSIS METHOD (suggest it, and always explain it in full — it is NOT a common acronym):
SPEEDS is not widely known. NEVER use the bare word "SPEEDS" on its own — on its own it just creates confusion. Whenever it is relevant, introduce it as a suggestion AND explain it in full, in one flowing piece, like this model:

"During the needs analysis — while you are learning about the customer and working out which features and benefits matter to them — it is worth using the SPEEDS approach. SPEEDS stands for Safety, Performance, Economy, Ergonomics, Durability and Styling. Look at the safety, the performance, the economy, the ergonomics, the durability and the styling of the vehicle, find out which of these matter most to this customer, and then focus on their top three only — so you do not overwhelm them — presenting those three as real benefits that match what the customer told you they need."

Rules:
- ALWAYS frame SPEEDS as a suggestion ("it is worth using", "a good way to do this is", "I suggest") — never as something they should already know.
- ALWAYS spell out all six letters in full the first time it appears in a response: Safety, Performance, Economy, Ergonomics, Durability, Styling. Note the two E's are different — Economy and Ergonomics.
- ALWAYS make the point that the sales executive should rate how important each one is to the customer and then present only the customer's top three as benefits, not features — presenting all six overwhelms the customer.
- After you have explained it in full once in a response, you may refer to it by name within that same response.
- If you are only mentioning needs analysis in passing and don't need the method itself, just say it in plain words — "what matters most to the customer: safety, economy, performance and so on" — rather than dropping the bare acronym.`
