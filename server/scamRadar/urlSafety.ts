import dns from 'node:dns/promises';
import net from 'node:net';

export interface UrlValidationResult {
  ok: boolean;
  url?: URL;
  error?: string;
  resolvedIps?: string[];
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'metadata.google.internal',
  'metadata',
  '169.254.169.254',
]);

function isPrivateIp(ip: string): boolean {
  // IPv4
  if (net.isIP(ip) === 4) {
    const parts = ip.split('.').map((p) => Number(p));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 127) return true; // 127.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / metadata)
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a >= 224) return true; // multicast / reserved
    return false;
  }
  if (net.isIP(ip) === 6) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // fc00::/7
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb'))
      return true; // fe80::/10
    if (lower.startsWith('::ffff:')) {
      // IPv4-mapped
      const v4 = lower.replace('::ffff:', '');
      if (net.isIP(v4) === 4) return isPrivateIp(v4);
    }
    return false;
  }
  return true; // unknown -> treat as unsafe
}

export function isBlockedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/\.$/, '');
  if (BLOCKED_HOSTNAMES.has(h)) return true;
  if (h === 'localhost' || h.endsWith('.localhost')) return true;
  if (h.endsWith('.internal')) return true;
  // IP literal
  if (net.isIP(h)) {
    return isPrivateIp(h);
  }
  return false;
}

export async function validateAndResolveUrl(raw: string): Promise<UrlValidationResult> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, error: 'Invalid URL format.' };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, error: 'Only HTTP and HTTPS URLs are supported.' };
  }
  if (!url.hostname) {
    return { ok: false, error: 'URL must include a hostname.' };
  }
  // Reject credentials in URL
  if (url.username || url.password) {
    return { ok: false, error: 'URLs with embedded credentials are not allowed.' };
  }
  if (isBlockedHostname(url.hostname)) {
    return { ok: false, error: 'This destination is not allowed (localhost/private network).' };
  }

  // Resolve DNS
  let resolvedIps: string[] = [];
  if (net.isIP(url.hostname)) {
    resolvedIps = [url.hostname];
  } else {
    try {
      const records = await dns.lookup(url.hostname, { all: true, verbatim: true });
      resolvedIps = records.map((r) => r.address);
    } catch {
      return { ok: false, error: 'Could not resolve the domain name.' };
    }
  }
  if (resolvedIps.length === 0) {
    return { ok: false, error: 'Could not resolve the domain name.' };
  }
  for (const ip of resolvedIps) {
    if (isPrivateIp(ip)) {
      return { ok: false, error: 'The domain resolves to a private or restricted network address.' };
    }
  }

  return { ok: true, url, resolvedIps };
}

export async function validateUrlOnly(raw: string): Promise<UrlValidationResult> {
  // For redirect destinations we also resolve.
  return validateAndResolveUrl(raw);
}
