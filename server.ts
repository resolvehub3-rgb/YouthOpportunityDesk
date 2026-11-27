import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createAiProvider, validateAssistRequest } from './server/ai/provider.ts';
import { performScan } from './server/scamRadar/scan.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Simple in-memory sliding window rate limiter for AI endpoints
const rateLimitWindowMs = 60_000;
const rateLimitMaxRequests = 20;
const requestLogByIp = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (requestLogByIp.get(ip) ?? []).filter(
    (ts) => now - ts < rateLimitWindowMs
  );
  if (timestamps.length >= rateLimitMaxRequests) {
    requestLogByIp.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  requestLogByIp.set(ip, timestamps);
  return false;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  const aiProvider = createAiProvider();

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      aiConfigured: aiProvider.isConfigured(),
      aiProvider: aiProvider.name,
      supabaseConfigured: Boolean(
        process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY
      ),
    });
  });

  app.get('/api/ai/status', (_req, res) => {
    res.json({
      available: aiProvider.isConfigured(),
      provider: aiProvider.name,
    });
  });

  app.post('/api/ai/assist', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      return res.status(429).json({
        code: 'RATE_LIMITED',
        error: 'Too many requests to the AI Assistant. Please wait a minute and try again.',
      });
    }

    if (!aiProvider.isConfigured()) {
      return res.status(503).json({
        code: 'AI_UNAVAILABLE',
        error:
          'The AI Opportunity Assistant is currently unavailable because server-side AI credentials (GEMINI_API_KEY) are not configured. You can still read all listed requirements and visit the official provider website directly.',
      });
    }

    const validation = validateAssistRequest(req.body);
    if (!validation.valid || !validation.data) {
      return res.status(400).json({
        code: 'INVALID_REQUEST',
        error: validation.error || 'Invalid request payload.',
      });
    }

    try {
      const result = await aiProvider.answerOpportunityQuestion(validation.data);
      return res.json(result);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to process AI request.';
      console.error('AI assistant error:', message);
      return res.status(502).json({
        code: 'AI_UPSTREAM_ERROR',
        error:
          'The AI Assistant could not complete your request right now. Please refer to the official opportunity listing and source link directly.',
      });
    }
  });

  // Scam Radar scan endpoint
  app.post('/api/scam-radar/scan', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      return res.status(429).json({
        code: 'RATE_LIMITED',
        error: 'Too many scan requests. Please wait a minute and try again.',
      });
    }

    const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!url) {
      return res.status(400).json({ code: 'INVALID_URL', error: 'Please provide a URL to scan.' });
    }
    if (url.length > 2048) {
      return res.status(400).json({ code: 'INVALID_URL', error: 'URL is too long.' });
    }

    try {
      const result = await performScan(url);
      return res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Scan failed.';
      console.error('ScamRadar scan error:', message);
      return res.status(500).json({ code: 'SCAN_ERROR', error: 'Unable to complete the scan right now.' });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    const nets = os.networkInterfaces();
    const lanIp = Object.values(nets)
      .flat()
      .find((n) => n && n.family === 'IPv4' && !n.internal)?.address;
    console.log(`Youth Opportunity Desk server running on http://localhost:${PORT}`);
    if (lanIp) {
      console.log(`Mobile / same-network access: http://${lanIp}:${PORT}`);
    }
  });
}

startServer();
