/** @param {Record<string, any>[]} leads */
export function leadsToNdJson(leads) {
  return leads.map((lead) => JSON.stringify(lead)).join('\n') + (leads.length ? '\n' : '');
}
