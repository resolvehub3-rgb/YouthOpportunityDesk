import { safeFetch } from './fetcher';
import { analyzePage } from './analyzer';
import { validateAndResolveUrl } from './urlSafety';
import { GoogleGenAI, Type } from '@google/genai';

export interface ScanResult {
  submittedUrl: string;
  normalizedUrl: string | null;
  finalUrl: string | null;
  domain: string | null;
  redirectChain: string[];
  accessible: boolean;
  verdict: 'LOW RISK' | 'SUSPICIOUS' | 'HIGH RISK' | 'UNABLE TO VERIFY';
  riskScore: number | null;
  checks: { id: string; label: string; status: string; evidence: string[] }[];
  findings: { id: string; category: string; severity: string; title: string; evidence: string[]; explanation: string }[];
  extracted: any;
  recommendations: string[];
  aiAnalysis: { summary: string; additionalWarnings: { title: string; evidence: string; explanation: string }[] } | null;
  scannedAt: string;
  error?: string;
}

const RECOMMENDATIONS = [
  'Verify the opportunity through the official organization website.',
  'Do not send money to unverified personal accounts.',
  'Do not share passwords or OTPs.',
  'Confirm deadlines directly with the organization.',
];

function computeScore(findings: { severity: string }[]): number {
  let score = 0;
  for (const f of findings) {
    if (f.severity === 'high') score += 25;
    else if (f.severity === 'warning') score += 10;
    else score += 2;
  }
  return Math.min(100, score);
}

function verdictFromScore(score: number | null, accessible: boolean, findings: any[]): ScanResult['verdict'] {
  if (!accessible) return 'UNABLE TO VERIFY';
  if (score === null) return 'UNABLE TO VERIFY';
  if (findings.some((f) => f.severity === 'high')) return 'HIGH RISK';
  if (score >= 60) return 'HIGH RISK';
  if (score >= 25) return 'SUSPICIOUS';
  return 'LOW RISK';
}

async function runAiAnalysis(extractedText: string, findings: any[]): Promise<ScanResult['aiAnalysis']> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  try {
    const ai = new GoogleGenAI({ apiKey });
    const findingsText = findings.map((f) => `- ${f.title}: ${f.explanation} (evidence: ${f.evidence.join('; ')})`).join('\n');
    const prompt = `You are assisting a scam-detection tool. Analyse ONLY the evidence below collected from a webpage. Do not invent facts. Identify additional warning signs if any and summarize.

PAGE TEXT (truncated):
${extractedText.slice(0, 4000)}

DETECTED FINDINGS:
${findingsText || 'None'}

Return JSON with: summary (string), additionalWarnings (array of {title, evidence, explanation}). Only include additionalWarnings that are clearly supported by the page text. If none, return empty array.`;
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            additionalWarnings: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  evidence: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
                required: ['title', 'evidence', 'explanation'],
              },
            },
          },
          required: ['summary', 'additionalWarnings'],
        },
      },
    });
    const raw = (response.text ?? '').trim();
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      summary: typeof parsed.summary === 'string' ? parsed.summary : '',
      additionalWarnings: Array.isArray(parsed.additionalWarnings) ? parsed.additionalWarnings : [],
    };
  } catch (err) {
    console.error('ScamRadar AI analysis error:', err instanceof Error ? err.message : err);
    return null;
  }
}

export async function performScan(submittedUrl: string): Promise<ScanResult> {
  const scannedAt = new Date().toISOString();
  const validation = await validateAndResolveUrl(submittedUrl);
  if (!validation.ok || !validation.url) {
    return {
      submittedUrl,
      normalizedUrl: null,
      finalUrl: null,
      domain: null,
      redirectChain: [],
      accessible: false,
      verdict: 'UNABLE TO VERIFY',
      riskScore: null,
      checks: [],
      findings: [],
      extracted: null,
      recommendations: RECOMMENDATIONS,
      aiAnalysis: null,
      scannedAt,
      error: validation.error || 'Invalid URL.',
    };
  }

  const normalizedUrl = validation.url.toString();
  const domain = validation.url.hostname;

  const fetchResult = await safeFetch(normalizedUrl);

  if (!fetchResult.ok && !fetchResult.body) {
    // inaccessible
    const { checks, findings, extracted } = analyzePage({
      url: normalizedUrl,
      finalUrl: fetchResult.finalUrl || normalizedUrl,
      domain,
      redirectChain: fetchResult.redirectChain,
      html: null,
      fetchOk: false,
      fetchError: fetchResult.error,
    });
    return {
      submittedUrl,
      normalizedUrl,
      finalUrl: fetchResult.finalUrl || null,
      domain,
      redirectChain: fetchResult.redirectChain,
      accessible: false,
      verdict: 'UNABLE TO VERIFY',
      riskScore: null,
      checks,
      findings,
      extracted,
      recommendations: RECOMMENDATIONS,
      aiAnalysis: null,
      scannedAt,
      error: fetchResult.error,
    };
  }

  const html = fetchResult.body;
  const finalUrl = fetchResult.finalUrl;
  const finalDomain = (() => {
    try {
      return new URL(finalUrl).hostname;
    } catch {
      return domain;
    }
  })();

  const { extracted, checks, findings } = analyzePage({
    url: normalizedUrl,
    finalUrl,
    domain: finalDomain,
    redirectChain: fetchResult.redirectChain,
    html,
    fetchOk: true,
  });

  const score = computeScore(findings);
  const verdict = verdictFromScore(score, true, findings);

  // AI analysis
  const aiAnalysis = await runAiAnalysis(extracted.text || '', findings);

  // Merge AI additional warnings into findings? Keep separate in aiAnalysis. But also maybe append as findings? The UI can show aiAnalysis separately. We'll keep separate.

  return {
    submittedUrl,
    normalizedUrl,
    finalUrl,
    domain: finalDomain,
    redirectChain: fetchResult.redirectChain,
    accessible: true,
    verdict,
    riskScore: score,
    checks,
    findings,
    extracted,
    recommendations: RECOMMENDATIONS,
    aiAnalysis,
    scannedAt,
  };
}
