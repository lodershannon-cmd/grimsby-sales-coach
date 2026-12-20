/**
 * Unit tests for the OpenAI fallback helper (lib/ai/coachCompletion).
 *
 * No real network calls — global.fetch is mocked per scenario so we can prove
 * the fallback logic deterministically:
 *   - primary times out  -> falls back to the second model and succeeds
 *   - primary + fallback both fail -> typed failure (UPSTREAM_ERROR / TIMEOUT)
 *   - healthy primary -> used directly, fallback never called
 *   - missing API key -> CONFIG_ERROR
 *
 * Run: npx tsx tests/unit/coachCompletion.test.ts
 */

import { callCoachCompletion } from '../../lib/ai/coachCompletion'

let failures = 0
function assert(cond: boolean, msg: string) {
  if (cond) {
    console.log(`  PASS: ${msg}`)
  } else {
    failures++
    console.error(`  FAIL: ${msg}`)
  }
}

type FetchImpl = (url: string, init: { body: string }) => Promise<unknown>
function mockFetch(impl: FetchImpl) {
  // @ts-expect-error – assigning a test double to global fetch
  global.fetch = (url: string, init: { body: string }) => impl(url, init)
}

function okResponse(content: string) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message: { content } }] }),
    text: async () => content,
  }
}
function httpError(status: number) {
  return { ok: false, status, text: async () => `error ${status}`, json: async () => ({}) }
}
function abortError() {
  const e = new Error('The operation was aborted')
  e.name = 'AbortError'
  return e
}

const baseParams = { system: 'sys', user: 'usr', temperature: 0.4, maxTokens: 1200 }

async function run() {
  process.env.OPENAI_API_KEY = 'test-key'
  process.env.OPENAI_MODEL = 'gpt-4o-mini'
  process.env.OPENAI_FALLBACK_MODEL = 'gpt-4o'

  // 1. Primary times out -> fallback succeeds
  {
    const calls: string[] = []
    mockFetch(async (_url, init) => {
      const model = JSON.parse(init.body).model as string
      calls.push(model)
      if (model === 'gpt-4o-mini') throw abortError()
      return okResponse('{"answer":"ok"}')
    })
    const r = await callCoachCompletion(baseParams)
    assert(r.ok === true, 'primary timeout -> overall success')
    assert(r.ok && r.modelUsed === 'gpt-4o', 'fell back to gpt-4o')
    assert(r.ok && r.content === '{"answer":"ok"}', 'returns fallback content')
    assert(calls.length === 2 && calls[0] === 'gpt-4o-mini' && calls[1] === 'gpt-4o', 'tried primary then fallback')
  }

  // 2. Healthy primary -> used directly, fallback never called
  {
    const calls: string[] = []
    mockFetch(async (_url, init) => {
      const model = JSON.parse(init.body).model as string
      calls.push(model)
      return okResponse('{"answer":"fast"}')
    })
    const r = await callCoachCompletion(baseParams)
    assert(r.ok && r.modelUsed === 'gpt-4o-mini', 'healthy primary used')
    assert(calls.length === 1, 'fallback not called when primary succeeds')
  }

  // 3. Primary timeout + fallback HTTP 500 -> UPSTREAM_ERROR / 502
  {
    mockFetch(async (_url, init) => {
      const model = JSON.parse(init.body).model as string
      if (model === 'gpt-4o-mini') throw abortError()
      return httpError(500)
    })
    const r = await callCoachCompletion(baseParams)
    assert(!r.ok && r.code === 'UPSTREAM_ERROR' && r.status === 502, 'both fail (last http) -> UPSTREAM_ERROR 502')
  }

  // 4. Both models time out -> TIMEOUT / 504
  {
    mockFetch(async () => {
      throw abortError()
    })
    const r = await callCoachCompletion(baseParams)
    assert(!r.ok && r.code === 'TIMEOUT' && r.status === 504, 'both time out -> TIMEOUT 504')
  }

  // 5. Empty content from primary -> fallback succeeds
  {
    mockFetch(async (_url, init) => {
      const model = JSON.parse(init.body).model as string
      if (model === 'gpt-4o-mini') return okResponse('   ')
      return okResponse('{"answer":"recovered"}')
    })
    const r = await callCoachCompletion(baseParams)
    assert(r.ok && r.content === '{"answer":"recovered"}', 'empty primary body -> falls back')
  }

  // 6. Same primary + fallback collapses to one attempt
  {
    process.env.OPENAI_MODEL = 'gpt-4o'
    process.env.OPENAI_FALLBACK_MODEL = 'gpt-4o'
    const calls: string[] = []
    mockFetch(async (_url, init) => {
      calls.push(JSON.parse(init.body).model as string)
      return okResponse('{"answer":"single"}')
    })
    const r = await callCoachCompletion(baseParams)
    assert(r.ok && calls.length === 1, 'duplicate models -> single attempt')
    process.env.OPENAI_MODEL = 'gpt-4o-mini'
    process.env.OPENAI_FALLBACK_MODEL = 'gpt-4o'
  }

  // 7. Missing API key -> CONFIG_ERROR / 503
  {
    delete process.env.OPENAI_API_KEY
    const r = await callCoachCompletion(baseParams)
    assert(!r.ok && r.code === 'CONFIG_ERROR' && r.status === 503, 'no key -> CONFIG_ERROR 503')
    process.env.OPENAI_API_KEY = 'test-key'
  }

  console.log(failures === 0 ? '\nAll coachCompletion tests passed.' : `\n${failures} test(s) FAILED.`)
  process.exit(failures === 0 ? 0 : 1)
}

run()
