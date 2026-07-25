/** @param {unknown} value */
function cell(value) {
  const raw = (Array.isArray(value) ? value.join('; ') : String(value ?? '')).replace(/\u0000/g, '');
  const formulaCandidate = raw.replace(/^[\s\uFEFF\u200B]+/, '');
  const text = /^[=+\-@]/.test(formulaCandidate) ? `'${raw}` : raw;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** @param {Record<string, any>[]} leads */
export function leadsToCsv(leads) {
  const headers = [
    'company', 'domain', 'website', 'score', 'description', 'locations', 'emails', 'email_mx',
    'phones', 'technologies', 'linkedin', 'instagram', 'x', 'evidence_urls', 'reasons', 'last_checked',
  ];
  const rows = leads.map((lead) => [
    lead.company,
    lead.domain,
    lead.website,
    lead.score,
    lead.description,
    lead.locations,
    (lead.emails ?? []).map((email) => email.address),
    (lead.emails ?? []).map((email) => `${email.address}:${email.mx == null ? 'unchecked' : email.mx}`),
    lead.phones,
    (lead.technologies ?? []).map((technology) => technology.name ?? technology),
    lead.socials?.linkedin,
    lead.socials?.instagram,
    lead.socials?.x,
    [...new Set((lead.evidence ?? []).map((evidence) => evidence.sourceUrl))],
    lead.reasons,
    lead.lastChecked,
  ]);
  return `${[headers, ...rows].map((row) => row.map(cell).join(',')).join('\n')}\n`;
}
