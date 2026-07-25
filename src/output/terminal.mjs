const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const code = (value, number) => (useColor ? `\u001b[${number}m${value}\u001b[0m` : value);
export const colors = {
  bold: (value) => code(value, 1),
  dim: (value) => code(value, 2),
  green: (value) => code(value, 32),
  yellow: (value) => code(value, 33),
  red: (value) => code(value, 31),
  cyan: (value) => code(value, 36),
};

/** @param {number} score */
function scoreText(score) {
  const value = String(score).padStart(3, ' ');
  if (score >= 75) return colors.green(value);
  if (score >= 50) return colors.yellow(value);
  return colors.red(value);
}

/** @param {string} value @param {number} width */
function truncate(value, width) {
  const text = String(value ?? '');
  return text.length <= width ? text.padEnd(width) : `${text.slice(0, Math.max(0, width - 1))}…`;
}

/** @param {Record<string, any>} run */
export function formatRun(run) {
  const lines = [];
  lines.push('');
  lines.push(`${colors.bold('ICP Scout')}  ${colors.dim(run.id)}`);
  lines.push(`${colors.dim('Query:')} ${run.query || '(direct URL scan)'}`);
  lines.push(
    `${colors.dim('Scanned:')} ${run.stats.scanned}  ${colors.dim('Qualified:')} ${run.stats.qualified}  ${colors.dim('Errors:')} ${run.stats.errors}  ${colors.dim('Time:')} ${(run.stats.durationMs / 1000).toFixed(1)}s`,
  );
  lines.push('');
  lines.push(`${colors.dim('FIT')}  ${truncate('COMPANY', 27)} ${truncate('DOMAIN', 28)} ${truncate('WHY', 43)}`);
  lines.push(colors.dim('─'.repeat(108)));
  for (const lead of (run.leads ?? []).slice(0, 30)) {
    lines.push(
      `${scoreText(lead.score)}  ${truncate(lead.company, 27)} ${truncate(lead.domain, 28)} ${truncate(lead.reasons?.[0] ?? '', 43)}`,
    );
  }
  if (!(run.leads ?? []).length) lines.push(colors.dim('No leads met the minimum score.'));
  lines.push('');
  if (run.savedTo) lines.push(`${colors.dim('Saved:')} ${run.savedTo}`);
  return lines.join('\n');
}
