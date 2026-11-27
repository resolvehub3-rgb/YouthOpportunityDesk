export interface ScanFinding {
  id: string;
  category: string;
  severity: 'info' | 'warning' | 'high';
  title: string;
  evidence: string[];
  explanation: string;
}

export interface ScanCheck {
  id: string;
  label: string;
  status: 'passed' | 'warning' | 'high_risk' | 'not_found' | 'unable' | 'not_checked';
  evidence: string[];
}

export interface ScanExtracted {
  title: string | null;
  siteName: string | null;
  metaDescription: string | null;
  text: string;
  emails: string[];
  phones: string[];
  deadlineRaw: string | null;
  deadlineIso: string | null;
  deadlineStatus: 'open' | 'expired' | 'not_stated' | 'unable';
  paymentMentions: string[];
  applicationFormDestination: string | null;
  isGoogleForm: boolean;
  externalForm: boolean;
  contactInfo: string[];
  opportunityTitle: string | null;
}

export interface ScanAiAnalysis {
  summary: string;
  additionalWarnings: { title: string; evidence: string; explanation: string }[];
}

export interface ScanResult {
  submittedUrl: string;
  normalizedUrl: string | null;
  finalUrl: string | null;
  domain: string | null;
  redirectChain: string[];
  accessible: boolean;
  verdict: 'LOW RISK' | 'SUSPICIOUS' | 'HIGH RISK' | 'UNABLE TO VERIFY';
  riskScore: number | null;
  checks: ScanCheck[];
  findings: ScanFinding[];
  extracted: ScanExtracted | null;
  recommendations: string[];
  aiAnalysis: ScanAiAnalysis | null;
  scannedAt: string;
  error?: string;
}

export async function scanUrl(url: string): Promise<ScanResult> {
  const res = await fetch('/api/scam-radar/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload?.error || 'Unable to complete the scan.');
  }
  return payload as ScanResult;
}
