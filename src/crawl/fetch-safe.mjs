import { lookup } from 'node:dns/promises';
import net from 'node:net';
import { IcpScoutError } from '../errors.mjs';

const DEFAULT_USER_AGENT =
  'ICPScout/0.1 (+https://github.com/GrimmReaper0/icp-scout; respectful public-web research)';

const BLOCKED_IPV4 = new net.BlockList();
const BLOCKED_IPV6 = new net.BlockList();
for (const [network, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
]) BLOCKED_IPV4.addSubnet(network, prefix, 'ipv4');
for (const [network, prefix] of [
  ['::', 96], ['::ffff:0:0', 96], ['64:ff9b::', 96], ['64:ff9b:1::', 48],
  ['100::', 64], ['2001::', 32], ['2001:2::', 48], ['2001:10::', 28],
  ['2001:20::', 28], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20],
  ['fc00::', 7], ['fe80::', 10], ['fec0::', 10], ['ff00::', 8],
]) BLOCKED_IPV6.addSubnet(network, prefix, 'ipv6');

/** @param {string} ip */
export function isBlockedIp(ip) {
  const normalized = ip.replace(/^\[|\]$/g, '').split('%')[0]?.toLowerCase() ?? '';
  const family = net.isIP(normalized);
  if (!family) return false;
  return family === 4
    ? BLOCKED_IPV4.check(normalized, 'ipv4')
    : BLOCKED_IPV6.check(normalized, 'ipv6');
}

/** @param {string} hostname */
export function isBlockedHostname(hostname) {
  const normalized = hostname.toLowerCase().replace(/\.$/, '');
  return (
    normalized === 'localhost' ||
    normalized.endsWith('.localhost') ||
    normalized.endsWith('.local') ||
    normalized.endsWith('.internal') ||
    normalized === 'metadata.google.internal'
  );
}

/**
 * @param {string | URL} input
 * @param {{ allowPrivate?: boolean, resolveDns?: (hostname: string) => Promise<string[]> }} [options]
 */
export async function assertSafeUrl(input, options = {}) {
  let url;
  try {
    url = input instanceof URL ? new URL(input.href) : new URL(input);
  } catch {
    throw new IcpScoutError(`Invalid URL: ${String(input)}`, { code: 'INVALID_URL' });
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new IcpScoutError(`Unsupported URL protocol: ${url.protocol}`, {
      code: 'UNSAFE_URL',
      hint: 'Only http:// and https:// URLs are supported.',
    });
  }
  if (url.username || url.password) {
    throw new IcpScoutError('URLs containing embedded credentials are not allowed.', {
      code: 'UNSAFE_URL',
    });
  }
  if (url.href.length > 4_096) {
    throw new IcpScoutError('URL is too long.', { code: 'INVALID_URL' });
  }

  if (options.allowPrivate) return url;
  const hostname = url.hostname.replace(/^\[|\]$/g, '');
  if (isBlockedHostname(hostname)) {
    throw new IcpScoutError(`Private or local hostname blocked: ${hostname}`, {
      code: 'PRIVATE_NETWORK_BLOCKED',
      hint: 'Use --allow-private only for systems you control.',
    });
  }

  if (net.isIP(hostname)) {
    if (isBlockedIp(hostname)) {
      throw new IcpScoutError(`Private or reserved IP blocked: ${hostname}`, {
        code: 'PRIVATE_NETWORK_BLOCKED',
      });
    }
    return url;
  }

  const resolver =
    options.resolveDns ??
    (async (hostname) => {
      const records = await lookup(hostname, { all: true, verbatim: true });
      return records.map((record) => record.address);
    });

  let addresses;
  try {
    addresses = await resolver(hostname);
  } catch (error) {
    throw new IcpScoutError(`DNS lookup failed for ${hostname}`, {
      code: 'DNS_LOOKUP_FAILED',
      cause: error,
    });
  }
  if (!addresses.length) {
    throw new IcpScoutError(`No DNS records found for ${hostname}`, {
      code: 'DNS_LOOKUP_FAILED',
    });
  }
  const blocked = addresses.find(isBlockedIp);
  if (blocked) {
    throw new IcpScoutError(`URL resolves to a private or reserved address: ${blocked}`, {
      code: 'PRIVATE_NETWORK_BLOCKED',
      hint: 'This protection reduces SSRF risk when the dashboard scans user-supplied URLs.',
    });
  }
  return url;
}

/**
 * Fetch a bounded text response and revalidate every redirect.
 * @param {string | URL} input
 * @param {{
 *   allowPrivate?: boolean,
 *   timeoutMs?: number,
 *   maxBytes?: number,
 *   maxRedirects?: number,
 *   userAgent?: string,
 *   headers?: Record<string, string>,
 *   fetchImpl?: typeof fetch,
 *   resolveDns?: (hostname: string) => Promise<string[]>,
 * }} [options]
 */
export async function fetchText(input, options = {}) {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  if (!fetchImpl) throw new IcpScoutError('This Node.js runtime does not provide fetch().');
  const timeoutMs = options.timeoutMs ?? 12_000;
  const maxBytes = options.maxBytes ?? 1_500_000;
  const maxRedirects = options.maxRedirects ?? 5;
  let current = await assertSafeUrl(input, options);

  for (let redirect = 0; redirect <= maxRedirects; redirect += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response;
    try {
      response = await fetchImpl(current, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'user-agent': options.userAgent ?? DEFAULT_USER_AGENT,
          accept: 'text/html,application/xhtml+xml,application/json,text/plain;q=0.8,*/*;q=0.1',
          'accept-language': 'en,*;q=0.5',
          ...options.headers,
        },
      });
    } catch (error) {
      const timedOut = controller.signal.aborted;
      throw new IcpScoutError(
        timedOut ? `Request timed out after ${timeoutMs}ms: ${current.href}` : `Request failed: ${current.href}`,
        { code: timedOut ? 'FETCH_TIMEOUT' : 'FETCH_FAILED', cause: error },
      );
    } finally {
      clearTimeout(timer);
    }

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get('location');
      if (!location) {
        throw new IcpScoutError(`Redirect without a Location header: ${current.href}`, {
          code: 'INVALID_REDIRECT',
        });
      }
      if (redirect === maxRedirects) {
        throw new IcpScoutError(`Too many redirects while fetching ${String(input)}`, {
          code: 'TOO_MANY_REDIRECTS',
        });
      }
      current = await assertSafeUrl(new URL(location, current), options);
      continue;
    }

    const declaredLength = Number(response.headers.get('content-length') ?? 0);
    if (declaredLength > maxBytes) {
      throw new IcpScoutError(`Response exceeds the ${maxBytes.toLocaleString()} byte limit.`, {
        code: 'RESPONSE_TOO_LARGE',
      });
    }

    const decoder = new TextDecoder();
    let bytes = 0;
    let text = '';
    const reader = response.body?.getReader();
    if (reader) {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        bytes += chunk.value.byteLength;
        if (bytes > maxBytes) {
          await reader.cancel();
          throw new IcpScoutError(`Response exceeds the ${maxBytes.toLocaleString()} byte limit.`, {
            code: 'RESPONSE_TOO_LARGE',
          });
        }
        text += decoder.decode(chunk.value, { stream: true });
      }
      text += decoder.decode();
    } else {
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength > maxBytes) {
        throw new IcpScoutError(`Response exceeds the ${maxBytes.toLocaleString()} byte limit.`, {
          code: 'RESPONSE_TOO_LARGE',
        });
      }
      bytes = buffer.byteLength;
      text = decoder.decode(buffer);
    }

    return {
      url: current.href,
      status: response.status,
      ok: response.ok,
      headers: Object.fromEntries(response.headers.entries()),
      text,
      bytes,
    };
  }

  throw new IcpScoutError('Unreachable redirect state.', { code: 'FETCH_FAILED' });
}
