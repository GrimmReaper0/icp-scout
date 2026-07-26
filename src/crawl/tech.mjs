import { snippetAround, unique } from '../util.mjs';

const DEFINITIONS = [
  ['Shopify', [/cdn\.shopify\.com/i, /shopify\.theme/i, /myshopify\.com/i, /x-shopid/i]],
  ['BigCommerce', [/cdn\d*\.bigcommerce\.com/i, /bigcommerce\.com\/s-/i, /window\.BCData/i, /stencil\/.*bigcommerce/i]],
  ['WooCommerce', [/woocommerce/i, /wc-ajax/i, /wp-content\/plugins\/woocommerce/i]],
  ['WordPress', [/wp-content/i, /wp-includes/i, /wordpress/i]],
  ['Webflow', [/webflow\.com/i, /data-wf-page/i]],
  ['Wix', [/wixstatic\.com/i, /wix-code/i]],
  ['Squarespace', [/static1\.squarespace\.com/i, /squarespace/i]],
  ['Next.js', [/_next\/static/i, /__next_data__/i, /x-powered-by:\s*next\.js/i]],
  ['React', [/data-reactroot/i, /react-dom/i, /__react/i]],
  ['Vue', [/data-v-[a-f0-9]+/i, /vue\.runtime/i, /__vue__/i]],
  ['Svelte', [/svelte-[a-z0-9]+/i, /__svelte/i]],
  ['HubSpot', [/js\.hs-scripts\.com/i, /hubspot/i]],
  ['Intercom', [/widget\.intercom\.io/i, /intercomsettings/i]],
  ['Klaviyo', [/static\.klaviyo\.com/i, /klaviyo/i]],
  ['Stripe', [/js\.stripe\.com/i, /stripe-js/i]],
  ['Segment', [/cdn\.segment\.com/i, /analytics\.load\(/i]],
  ['Google Analytics', [/googletagmanager\.com\/gtag/i, /google-analytics\.com/i, /gtag\(/i]],
  ['Plausible', [/plausible\.io\/js/i]],
  ['Vercel', [/x-vercel-id/i, /vercel\.app/i]],
  ['Cloudflare', [/cf-ray/i, /cloudflare/i]],
  ['Framer', [/framerusercontent\.com/i, /framer\.com\/m/i]],
  ['Ghost', [/ghost\/api/i, /content="ghost"/i]],
];

/**
 * @param {string} html
 * @param {Record<string, string>} [headers]
 */
export function detectTechnologies(html, headers = {}) {
  const headerText = Object.entries(headers)
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n');
  const haystack = `${html.slice(0, 750_000)}\n${headerText}`;
  const signals = [];
  for (const [name, patterns] of DEFINITIONS) {
    const match = patterns.find((pattern) => pattern.test(haystack));
    if (!match) continue;
    const found = haystack.match(match)?.[0] ?? name;
    signals.push({
      name,
      confidence: patterns.filter((pattern) => pattern.test(haystack)).length > 1 ? 'high' : 'medium',
      evidence: snippetAround(haystack, found, 70),
    });
  }
  return unique(signals.map((signal) => signal.name)).map(
    (name) => signals.find((signal) => signal.name === name),
  );
}
