/**
 * The OpenAI key is read from OPENAI_API_KEY. The test project on Vercel saved
 * it as OPEN_API_KEY (missing "I") and Vercel does not allow a secret to be
 * renamed, so both names are accepted. Server-side only; never sent to a browser.
 */
export function getOpenAIKey(): string | undefined {
  return process.env.OPENAI_API_KEY || process.env.OPEN_API_KEY || undefined
}
