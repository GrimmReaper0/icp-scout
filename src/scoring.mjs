import { clamp, tokenize, unique } from './util.mjs';

/** @param {string} haystack @param {string} term */
function containsTerm(haystack, term) {
  const normalized = term.toLowerCase().trim();
  if (!normalized) return false;
  if (/^[a-z0-9+#.]+$/i.test(normalized)) {
    const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(haystack);
  }
  return haystack.includes(normalized);
}

/** @param {string} haystack @param {string[]} terms */
function matchTerms(haystack, terms) {
  const normalized = unique(terms.map((term) => term.trim()).filter(Boolean));
  const matched = normalized.filter((term) => containsTerm(haystack, term));
  return { matched, missing: normalized.filter((term) => !matched.includes(term)), ratio: normalized.length ? matched.length / normalized.length : 0 };
}

/**
 * Deterministically score a lead. No model call is required and every point is explainable.
 * @param {Record<string, any>} lead
 * @param {string} documentText
 * @param {{ description?: string, include?: string[], mustHave?: string[], exclude?: string[], locations?: string[], technologies?: string[] }} icp
 */
export function scoreLead(lead, documentText, icp) {
  const technologyNames = (lead.technologies ?? []).map((item) => String(item.name ?? item));
  const locations = (lead.locations ?? []).map(String);
  const haystack = [
    lead.company,
    lead.domain,
    lead.description,
    documentText,
    technologyNames.join(' '),
    locations.join(' '),
  ]
    .join('\n')
    .toLowerCase();

  const descriptionTerms = tokenize(icp.description ?? '');
  const relevance = matchTerms(haystack, descriptionTerms);
  const include = matchTerms(haystack, icp.include ?? []);
  const mustHave = matchTerms(haystack, icp.mustHave ?? []);
  const exclude = matchTerms(haystack, icp.exclude ?? []);
  const technology = matchTerms(technologyNames.join(' ').toLowerCase(), icp.technologies ?? []);
  const location = matchTerms(locations.join(' ').toLowerCase(), icp.locations ?? []);
  const hasEmail = (lead.emails ?? []).some((email) => email.mx !== false);
  const hasAnyEmail = (lead.emails ?? []).length > 0;
  const hasAlternativeContact = (lead.phones ?? []).length > 0 || Object.keys(lead.socials ?? {}).length > 0;
  const contactRatio = hasEmail ? 1 : hasAnyEmail ? 0.85 : hasAlternativeContact ? 0.45 : 0;
  const evidenceRatio = Math.min((lead.evidence ?? []).length / 8, 1);

  const dimensions = [
    { key: 'relevance', label: 'query relevance', weight: 40, ratio: relevance.ratio, enabled: descriptionTerms.length > 0 },
    { key: 'include', label: 'preferred signals', weight: 15, ratio: include.ratio, enabled: (icp.include ?? []).length > 0 },
    { key: 'mustHave', label: 'required signals', weight: 20, ratio: mustHave.ratio, enabled: (icp.mustHave ?? []).length > 0 },
    { key: 'technology', label: 'technology fit', weight: 10, ratio: technology.ratio, enabled: (icp.technologies ?? []).length > 0 },
    { key: 'location', label: 'location fit', weight: 10, ratio: location.ratio, enabled: (icp.locations ?? []).length > 0 },
    { key: 'contactability', label: 'public contactability', weight: 10, ratio: contactRatio, enabled: true },
    { key: 'evidence', label: 'evidence depth', weight: 5, ratio: evidenceRatio, enabled: true },
  ].filter((dimension) => dimension.enabled);

  const activeWeight = dimensions.reduce((sum, dimension) => sum + dimension.weight, 0) || 1;
  /** @type {Record<string, number>} */
  const breakdown = {};
  let subtotal = 0;
  for (const dimension of dimensions) {
    const points = (dimension.weight / activeWeight) * 100 * clamp(dimension.ratio, 0, 1);
    breakdown[dimension.key] = Math.round(points * 10) / 10;
    subtotal += points;
  }

  const exclusionPenalty = Math.min(60, exclude.matched.length * 30);
  if (exclusionPenalty) breakdown.exclusions = -exclusionPenalty;
  const score = Math.round(clamp(subtotal - exclusionPenalty, 0, 100));
  const reasons = [];

  if (mustHave.matched.length) reasons.push(`Required: ${mustHave.matched.join(', ')}`);
  if (technology.matched.length) reasons.push(`Tech: ${technology.matched.join(', ')}`);
  if (location.matched.length) reasons.push(`Location: ${location.matched.join(', ')}`);
  if (include.matched.length) reasons.push(`Signals: ${include.matched.slice(0, 4).join(', ')}`);
  if (relevance.matched.length) reasons.push(`Relevant terms: ${relevance.matched.slice(0, 5).join(', ')}`);
  if (hasAnyEmail) reasons.push(`${lead.emails.length} public email${lead.emails.length === 1 ? '' : 's'} found`);
  if (mustHave.missing.length) reasons.push(`Missing required: ${mustHave.missing.join(', ')}`);
  if (exclude.matched.length) reasons.push(`Excluded signal: ${exclude.matched.join(', ')}`);
  if (!reasons.length) reasons.push('Limited public evidence for this ICP');

  return {
    score,
    breakdown,
    reasons: reasons.slice(0, 8),
    matches: {
      relevance,
      include,
      mustHave,
      technology,
      location,
      exclude,
    },
  };
}
