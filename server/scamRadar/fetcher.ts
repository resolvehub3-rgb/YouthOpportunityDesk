import { validateAndResolveUrl } from './urlSafety';

export interface FetchResult {
  ok: boolean;
  finalUrl: string;
  status: number;
  contentType: string;
  body: string;
  redirectChain: string[];
  error?: string;
  truncated: boolean;
}

const MAX_BYTES = 1_000_000; // 1MB
const TIMEOUT_MS = 8_000;
const MAX_REDIRECTS = 5;

export async function safeFetch(startUrl: string): Promise<FetchResult> {
  const redirectChain: string[] = [startUrl];
  let currentUrl = startUrl;
  let redirects = 0;

  while (true) {
    const validation = await validateAndResolveUrl(currentUrl);
    if (!validation.ok) {
      return {
        ok: false,
        finalUrl: currentUrl,
        status: 0,
        contentType: '',
        body: '',
        redirectChain,
        error: validation.error || 'URL validation failed.',
        truncated: false,
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(currentUrl, {
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'YouthOpportunityDesk-ScamRadar/1.0 (+https://youthopportunitydesk.org)',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
      });
    } catch (err) {
      clearTimeout(timer);
      const msg = err instanceof Error ? err.message : 'Request failed.';
      return {
        ok: false,
        finalUrl: currentUrl,
        status: 0,
        contentType: '',
        body: '',
        redirectChain,
        error: msg.includes('abort') ? 'Request timed out.' : msg,
        truncated: false,
      };
    }
    clearTimeout(timer);

    // Redirect handling
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location');
      if (!loc) {
        return {
          ok: false,
          finalUrl: currentUrl,
          status: res.status,
          contentType: res.headers.get('content-type') || '',
          body: '',
          redirectChain,
          error: 'Redirect with no Location header.',
          truncated: false,
        };
      }
      if (redirects >= MAX_REDIRECTS) {
        return {
          ok: false,
          finalUrl: currentUrl,
          status: res.status,
          contentType: '',
          body: '',
          redirectChain,
          error: 'Too many redirects.',
          truncated: false,
        };
      }
      let next: string;
      try {
        next = new URL(loc, currentUrl).toString();
      } catch {
        return {
          ok: false,
          finalUrl: currentUrl,
          status: res.status,
          contentType: '',
          body: '',
          redirectChain,
          error: 'Invalid redirect Location.',
          truncated: false,
        };
      }
      redirects += 1;
      currentUrl = next;
      redirectChain.push(next);
      continue;
    }

    // Read body with size limit
    const contentType = res.headers.get('content-type') || '';
    const reader = res.body?.getReader();
    if (!reader) {
      return {
        ok: res.ok,
        finalUrl: currentUrl,
        status: res.status,
        contentType,
        body: '',
        redirectChain,
        error: res.ok ? undefined : `HTTP ${res.status}`,
        truncated: false,
      };
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    let truncated = false;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        if (total + value.length > MAX_BYTES) {
          chunks.push(value.slice(0, MAX_BYTES - total));
          total = MAX_BYTES;
          truncated = true;
          try {
            await reader.cancel();
          } catch {
            // ignore
          }
          break;
        }
        chunks.push(value);
        total += value.length;
      }
    }

    const buffer = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      buffer.set(c, offset);
      offset += c.length;
    }
    const body = new TextDecoder('utf-8', { fatal: false }).decode(buffer);

    return {
      ok: res.ok,
      finalUrl: currentUrl,
      status: res.status,
      contentType,
      body,
      redirectChain,
      error: res.ok ? undefined : `HTTP ${res.status}`,
      truncated,
    };
  }
}
