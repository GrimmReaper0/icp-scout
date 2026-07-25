import { fetchText } from './fetch-safe.mjs';

/** @param {string} pattern */
function ruleRegex(pattern) {
  const endAnchored = pattern.endsWith('$');
  const withoutAnchor = endAnchored ? pattern.slice(0, -1) : pattern;
  const escaped = withoutAnchor.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${escaped}${endAnchored ? '$' : ''}`);
}

/** @param {string} text @param {string} [userAgent] */
export function parseRobots(text, userAgent = 'icpscout') {
  /** @type {{ agents: string[], rules: { type: 'allow' | 'disallow', pattern: string }[], crawlDelay: number | null }[]} */
  const groups = [];
  let current = { agents: [], rules: [], crawlDelay: null };
  let hasRules = false;

  const pushGroup = () => {
    if (current.agents.length) groups.push(current);
    current = { agents: [], rules: [], crawlDelay: null };
    hasRules = false;
  };

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+#.*$/, '').trim();
    if (!line || !line.includes(':')) continue;
    const index = line.indexOf(':');
    const field = line.slice(0, index).trim().toLowerCase();
    const value = line.slice(index + 1).trim();

    if (field === 'user-agent') {
      if (hasRules) pushGroup();
      current.agents.push(value.toLowerCase());
      continue;
    }
    if (!current.agents.length) continue;
    if (field === 'allow' || field === 'disallow') {
      if (!value && field === 'disallow') continue;
      current.rules.push({ type: field, pattern: value || '/' });
      hasRules = true;
    } else if (field === 'crawl-delay') {
      const delay = Number(value);
      if (Number.isFinite(delay) && delay >= 0) current.crawlDelay = delay;
      hasRules = true;
    }
  }
  pushGroup();

  const normalizedAgent = userAgent.toLowerCase();
  const matching = groups.filter((group) =>
    group.agents.some((agent) => agent === '*' || normalizedAgent.includes(agent)),
  );
  const specificity = Math.max(
    0,
    ...matching.flatMap((group) =>
      group.agents.filter((agent) => agent !== '*' && normalizedAgent.includes(agent)).map((agent) => agent.length),
    ),
  );
  const selected = matching.filter((group) => {
    if (specificity === 0) return group.agents.includes('*');
    return group.agents.some((agent) => agent !== '*' && agent.length === specificity);
  });
  const rules = selected.flatMap((group) => group.rules);
  const delays = selected.map((group) => group.crawlDelay).filter((value) => value !== null);

  return {
    crawlDelay: delays.length ? Math.max(...delays) : null,
    /** @param {string} path */
    isAllowed(path) {
      const matched = rules
        .filter((rule) => ruleRegex(rule.pattern).test(path))
        .sort((a, b) => b.pattern.length - a.pattern.length || (a.type === 'allow' ? -1 : 1));
      return matched[0]?.type !== 'disallow';
    },
    rules,
  };
}

/**
 * @param {URL} siteUrl
 * @param {Parameters<typeof fetchText>[1]} options
 */
export async function getRobotsPolicy(siteUrl, options = {}) {
  const robotsUrl = new URL('/robots.txt', siteUrl);
  try {
    const response = await fetchText(robotsUrl, { ...options, maxBytes: 250_000 });
    if (response.status === 401 || response.status === 403) {
      return { isAllowed: () => false, crawlDelay: null, rules: [] };
    }
    if (!response.ok) return { isAllowed: () => true, crawlDelay: null, rules: [] };
    return parseRobots(response.text);
  } catch {
    return { isAllowed: () => true, crawlDelay: null, rules: [] };
  }
}
