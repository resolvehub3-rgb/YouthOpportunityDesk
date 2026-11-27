import { performScan } from '../../server/scamRadar/scan';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  if (!url) {
    res.status(400).json({ code: 'INVALID_URL', error: 'Please provide a URL to scan.' });
    return;
  }
  if (url.length > 2048) {
    res.status(400).json({ code: 'INVALID_URL', error: 'URL is too long.' });
    return;
  }

  try {
    const result = await performScan(url);
    res.status(200).json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Scan failed.';
    console.error('ScamRadar scan error:', message);
    res.status(500).json({ code: 'SCAN_ERROR', error: 'Unable to complete the scan right now.' });
  }
}
