import { IcpScoutError } from '../errors.mjs';
import { clamp } from '../util.mjs';

/** @param {string} value */
function extractJson(value) {
  const fenced = value.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const candidate = fenced ?? value;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('No JSON object found in model response.');
  return JSON.parse(candidate.slice(start, end + 1));
}

/**
 * Rerank only from already-crawled facts. The model is not allowed to add facts.
 * @param {Record<string, any>[]} leads
 * @param {Record<string, any>} icp
 * @param {{ baseUrl?: string, apiKey?: string, model?: string, timeoutMs?: number }} [options]
 */
export async function rerankWithOpenAiCompatible(leads, icp, options = {}) {
  const baseUrl = (options.baseUrl ?? process.env.LLM_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/$/, '');
  const apiKey = options.apiKey ?? process.env.LLM_API_KEY ?? '';
  const model = options.model ?? process.env.LLM_MODEL ?? '';
  if (!model) return leads;
  if (!apiKey && !/localhost|127\.0\.0\.1/.test(baseUrl)) {
    throw new IcpScoutError('LLM_API_KEY is required for a remote reranker.', {
      code: 'MISSING_LLM_API_KEY',
    });
  }

  const compact = leads.slice(0, 30).map((lead) => ({
    domain: lead.domain,
    deterministicScore: lead.score,
    company: lead.company,
    description: lead.description,
    locations: lead.locations,
    technologies: lead.technologies.map((technology) => technology.name),
    publicEmails: lead.emails.map((email) => email.address),
    evidence: lead.evidence.slice(0, 12).map((item) => ({ field: item.field, value: item.value, quote: item.quote })),
  }));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 45_000);
  let response;
  try {
    response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        messages: [
          {
            role: 'system',
            content:
              'You rerank B2B company leads. Use only the supplied evidence. Never invent facts. Return strict JSON: {"scores":[{"domain":"...","score":0-100,"reason":"one sentence"}]}.',
          },
          {
            role: 'user',
            content: JSON.stringify({ icp, leads: compact }),
          },
        ],
      }),
    });
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    throw new IcpScoutError(`LLM reranker returned HTTP ${response.status}.`, {
      code: 'LLM_RERANK_FAILED',
    });
  }
  const payload = await response.json();
  const content = payload.choices?.[0]?.message?.content;
  const parsed = extractJson(String(content ?? ''));
  const scores = new Map(
    (Array.isArray(parsed.scores) ? parsed.scores : []).map((item) => [String(item.domain), item]),
  );
  return leads.map((lead) => {
    const modelScore = scores.get(lead.domain);
    if (!modelScore) return lead;
    const score = Math.round(lead.score * 0.7 + clamp(Number(modelScore.score), 0, 100) * 0.3);
    return {
      ...lead,
      score,
      scoreBreakdown: { ...lead.scoreBreakdown, llmRerank: clamp(Number(modelScore.score), 0, 100) },
      reasons: [String(modelScore.reason ?? '').slice(0, 220), ...lead.reasons].filter(Boolean).slice(0, 8),
    };
  });
}
