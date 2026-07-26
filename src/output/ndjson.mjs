/**
 * Serialize leads as newline-delimited JSON, with one complete lead per line.
 *
 * @param {Record<string, any>[]} leads
 * @returns {string}
 */
export function leadsToNdjson(leads) {
  if (!leads.length) return '';
  return `${leads.map((lead) => JSON.stringify(lead)).join('\n')}\n`;
}