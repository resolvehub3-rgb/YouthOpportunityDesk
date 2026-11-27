export interface Finding {
  id: string;
  category: string;
  severity: 'info' | 'warning' | 'high';
  title: string;
  evidence: string[];
  explanation: string;
}

export interface CheckResult {
  id: string;
  label: string;
  status: 'passed' | 'warning' | 'high_risk' | 'not_found' | 'unable' | 'not_checked';
  evidence: string[];
}

export interface Extracted {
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

const SUSPICIOUS_TLDS = ['.xyz', '.top', '.click', '.loan', '.work', '.gq', '.cf', '.tk', '.ml', '.ga', '.buzz', '.rest', '.fit'];
const PAYMENT_PHRASES = [
  'registration fee',
  'application fee',
  'processing fee',
  'interview payment',
  'send money before selection',
  'mobile money',
  'mpesa',
  'pay before',
  'payment required',
  'pay a fee',
  'application processing',
  'screening fee',
  'verification fee',
];
const SCAM_PHRASES: { phrase: string; severity: 'info' | 'warning' | 'high'; title: string; explanation: string }[] = [
  { phrase: 'guaranteed scholarship', severity: 'high', title: 'Guaranteed scholarship promise', explanation: 'Legitimate scholarships are competitive and never guaranteed in exchange for payment.' },
  { phrase: 'guaranteed job', severity: 'high', title: 'Guaranteed employment promise', explanation: 'No employer can guarantee a job before a proper selection process.' },
  { phrase: 'guaranteed admission', severity: 'high', title: 'Guaranteed admission promise', explanation: 'Admission decisions are made by institutions, not guaranteed by third parties.' },
  { phrase: '100% scholarship', severity: 'warning', title: 'Unrealistic 100% funding claim', explanation: 'Full funding claims should be verified against the official provider.' },
  { phrase: 'earn $', severity: 'warning', title: 'Unrealistic financial reward', explanation: 'Promises of large earnings with little effort are a common scam tactic.' },
  { phrase: 'earn money', severity: 'warning', title: 'Earnings promise', explanation: 'Opportunity listings rarely promise personal income; verify carefully.' },
  { phrase: 'act now', severity: 'warning', title: 'Urgency pressure tactic', explanation: 'Artificial urgency is used to rush applicants into paying or sharing data.' },
  { phrase: 'limited slots', severity: 'warning', title: 'Scarcity pressure tactic', explanation: 'Scarcity claims should be verified with the official organization.' },
  { phrase: 'expires today', severity: 'warning', title: 'Extreme urgency', explanation: 'Very short deadlines combined with payment requests are suspicious.' },
  { phrase: 'password', severity: 'high', title: 'Password request', explanation: 'Legitimate applications never ask for your account passwords.' },
  { phrase: 'otp', severity: 'high', title: 'OTP request', explanation: 'One-time passwords should never be shared with third parties.' },
  { phrase: 'bank account', severity: 'high', title: 'Bank account request', explanation: 'Sharing bank details with unverified parties is risky.' },
  { phrase: 'credit card', severity: 'high', title: 'Credit card request', explanation: 'Application fees, if any, are paid through official portals, not by sending card details.' },
  { phrase: 'social security', severity: 'high', title: 'Sensitive ID request', explanation: 'Sensitive identity numbers should not be submitted to unverified forms.' },
  { phrase: 'whatsapp', severity: 'info', title: 'WhatsApp contact', explanation: 'Contact solely via personal messaging apps is a warning sign for official organizations.' },
];

const DEADLINE_KEYWORDS = ['deadline', 'apply by', 'closing date', 'last date', 'application closes', 'expires on', 'due date', 'submit by'];

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function pickTitle(html: string): string | null {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (m) return m[1].replace(/\s+/g, ' ').trim() || null;
  const og = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
  if (og) return og[1].trim();
  const og2 = html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
  if (og2) return og2[1].trim();
  return null;
}

function pickMeta(html: string, name: string): string | null {
  const re1 = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]+content=["']([^"']+)["']`, 'i');
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${name}["']`, 'i');
  const m = html.match(re1) || html.match(re2);
  return m ? m[1].trim() : null;
}

function extractEmails(text: string): string[] {
  const matches = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
  return Array.from(new Set(matches));
}

function extractPhones(text: string): string[] {
  const matches = text.match(/(?:\+?\d[\d\s().-]{7,}\d)/g) || [];
  return Array.from(new Set(matches.map((m) => m.trim()))).slice(0, 10);
}

function extractLinks(html: string, baseUrl: string): { href: string; text: string }[] {
  const out: { href: string; text: string }[] = [];
  const re = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    try {
      const href = new URL(m[1], baseUrl).toString();
      out.push({ href, text: stripTags(m[2]) });
    } catch {
      // ignore
    }
  }
  return out;
}

function extractForms(html: string, baseUrl: string): { action: string; method: string }[] {
  const out: { action: string; method: string }[] = [];
  const re = /<form[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const tag = m[0];
    const actionMatch = tag.match(/action=["']([^"']+)["']/i);
    const methodMatch = tag.match(/method=["']([^"']+)["']/i);
    let action = actionMatch ? actionMatch[1] : '';
    try {
      action = action ? new URL(action, baseUrl).toString() : baseUrl;
    } catch {
      action = action || baseUrl;
    }
    out.push({ action, method: (methodMatch ? methodMatch[1] : 'get').toLowerCase() });
  }
  return out;
}

function findDeadline(text: string): { raw: string | null; iso: string | null } {
  const lower = text.toLowerCase();
  // Find sentences containing deadline keywords
  const sentences = text.split(/(?<=[.!?])\s+/);
  let candidate: string | null = null;
  for (const s of sentences) {
    const sl = s.toLowerCase();
    if (DEADLINE_KEYWORDS.some((k) => sl.includes(k))) {
      // extract a date-like substring
      const dateMatch = s.match(
        /\b(?:\d{1,2}[\s\-\/\.]\w{3,9}[\s\-\/\.]\d{2,4}|\w{3,9}\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/
      );
      if (dateMatch) {
        candidate = dateMatch[0];
        break;
      }
      // store raw sentence if no date
      if (!candidate) candidate = s.slice(0, 200);
    }
  }
  if (!candidate) {
    // try global date search near keywords
    const idx = lower.search(/deadline|apply by|closing date|last date/);
    if (idx >= 0) {
      const snippet = text.slice(Math.max(0, idx - 20), idx + 120);
      const dm = snippet.match(
        /\b(?:\d{1,2}[\s\-\/\.]\w{3,9}[\s\-\/\.]\d{2,4}|\w{3,9}\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/
      );
      if (dm) candidate = dm[0];
    }
  }
  let iso: string | null = null;
  if (candidate) {
    const parsed = new Date(candidate);
    if (!Number.isNaN(parsed.getTime())) {
      iso = parsed.toISOString();
    } else {
      // try a few common formats
      const alt = candidate.replace(/(\d{1,2})\s+(\w+)\s+(\d{4})/, '$2 $1, $3');
      const parsed2 = new Date(alt);
      if (!Number.isNaN(parsed2.getTime())) iso = parsed2.toISOString();
    }
  }
  return { raw: candidate, iso };
}

function classifyDeadline(iso: string | null, now: Date): 'open' | 'expired' | 'not_stated' | 'unable' {
  if (!iso) return 'not_stated';
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return 'unable';
  return t > now.getTime() ? 'open' : 'expired';
}

export function analyzePage(params: {
  url: string;
  finalUrl: string;
  domain: string;
  redirectChain: string[];
  html: string | null;
  fetchOk: boolean;
  fetchError?: string;
  status?: number;
}): { extracted: Extracted; checks: CheckResult[]; findings: Finding[]; } {
  const { url, finalUrl, domain, redirectChain, html, fetchOk, fetchError } = params;
  const findings: Finding[] = [];
  const checks: CheckResult[] = [];

  if (!fetchOk || !html) {
    // inaccessible
    checks.push({ id: 'website_authenticity', label: 'Website authenticity', status: 'unable', evidence: [fetchError || 'Website could not be accessed.'] });
    checks.push({ id: 'https_status', label: 'HTTPS status', status: 'not_checked', evidence: [] });
    checks.push({ id: 'domain_inspection', label: 'Domain inspection', status: 'not_checked', evidence: [] });
    checks.push({ id: 'redirect_inspection', label: 'Redirect inspection', status: redirectChain.length > 1 ? 'passed' : 'not_checked', evidence: redirectChain.length > 1 ? [`Redirects: ${redirectChain.join(' -> ')}`] : [] });
    checks.push({ id: 'deadline_status', label: 'Deadline status', status: 'unable', evidence: ['Website inaccessible; deadline could not be verified.'] });
    checks.push({ id: 'payment_detection', label: 'Payment detection', status: 'unable', evidence: ['Website inaccessible; content could not be inspected.'] });
    checks.push({ id: 'application_form', label: 'Application form inspection', status: 'unable', evidence: ['Website inaccessible.'] });
    checks.push({ id: 'organization_verification', label: 'Organization verification', status: 'unable', evidence: ['Website inaccessible.'] });

    const extracted: Extracted = {
      title: null,
      siteName: null,
      metaDescription: null,
      text: '',
      emails: [],
      phones: [],
      deadlineRaw: null,
      deadlineIso: null,
      deadlineStatus: 'unable',
      paymentMentions: [],
      applicationFormDestination: null,
      isGoogleForm: false,
      externalForm: false,
      contactInfo: [],
      opportunityTitle: null,
    };
    return { extracted, checks, findings };
  }

  const title = pickTitle(html);
  const siteName = pickMeta(html, 'og:site_name') || pickMeta(html, 'application-name');
  const metaDescription = pickMeta(html, 'description') || pickMeta(html, 'og:description');
  const text = stripTags(html);
  const lower = text.toLowerCase();
  const emails = extractEmails(text);
  const phones = extractPhones(text);
  const links = extractLinks(html, finalUrl);
  const forms = extractForms(html, finalUrl);

  // Domain inspection
  const hostname = new URL(finalUrl).hostname.toLowerCase();
  const domainFindings: string[] = [];
  let domainStatus: CheckResult['status'] = 'passed';
  // suspicious TLD
  if (SUSPICIOUS_TLDS.some((t) => hostname.endsWith(t))) {
    domainStatus = 'warning';
    domainFindings.push(`Domain uses a TLD often associated with abuse: ${hostname}`);
    findings.push({ id: 'suspicious_tld', category: 'domain', severity: 'warning', title: 'Suspicious top-level domain', evidence: [hostname], explanation: 'This domain extension is frequently used by low-trust or fraudulent sites.' });
  }
  // IP-based
  if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    domainStatus = 'high_risk';
    domainFindings.push('Site is hosted on a raw IP address rather than a domain name.');
    findings.push({ id: 'ip_based_url', category: 'domain', severity: 'high', title: 'IP-based URL', evidence: [hostname], explanation: 'Legitimate organizations almost always use a named domain, not a raw IP address.' });
  }
  // misleading: brand keywords in domain but not official? detect hyphenated "official"/"secure"/"login"
  if (/(^|-)(login|secure|verify|account|official|scholarship|grant)(-|$)/i.test(hostname) && !hostname.endsWith('.gov') && !hostname.endsWith('.edu') && !hostname.endsWith('.ac.uk')) {
    if (domainStatus !== 'high_risk') domainStatus = 'warning';
    domainFindings.push('Domain name contains trust-indicating keywords that can be used to mislead.');
    findings.push({ id: 'misleading_domain', category: 'domain', severity: 'warning', title: 'Misleading domain name', evidence: [hostname], explanation: 'Scam sites often put words like "official", "secure", or "verify" in the domain to appear trustworthy.' });
  }
  if (hostname.split('.').length > 4) {
    if (domainStatus === 'passed') domainStatus = 'warning';
    domainFindings.push('Unusually deep subdomain structure.');
    findings.push({ id: 'deep_subdomain', category: 'domain', severity: 'info', title: 'Deep subdomain structure', evidence: [hostname], explanation: 'Excessive subdomains can be used to obscure the real domain.' });
  }

  // HTTPS
  const isHttps = finalUrl.toLowerCase().startsWith('https://');
  const httpsStatus: CheckResult['status'] = isHttps ? 'passed' : 'warning';
  const httpsEvidence = [isHttps ? 'Connection uses HTTPS.' : 'Connection does not use HTTPS.'];
  if (!isHttps) {
    findings.push({ id: 'no_https', category: 'https', severity: 'warning', title: 'No HTTPS', evidence: [finalUrl], explanation: 'The site does not use HTTPS, so data sent to it is not encrypted.' });
  }

  // Redirect inspection
  let redirectStatus: CheckResult['status'] = 'passed';
  const redirectEvidence: string[] = [];
  if (redirectChain.length > 1) {
    redirectEvidence.push(`Redirect chain (${redirectChain.length} hops): ${redirectChain.join(' -> ')}`);
    // check final domain differs from initial
    try {
      const initialHost = new URL(redirectChain[0]).hostname;
      const finalHost = new URL(redirectChain[redirectChain.length - 1]).hostname;
      if (initialHost !== finalHost) {
        redirectStatus = 'warning';
        redirectEvidence.push(`Initial host "${initialHost}" differs from final host "${finalHost}".`);
        findings.push({ id: 'redirect_host_change', category: 'redirect', severity: 'warning', title: 'Redirect changes host', evidence: [`${initialHost} -> ${finalHost}`], explanation: 'The link redirects to a different host; verify the final destination is expected.' });
      }
    } catch {
      // ignore
    }
    // protocol downgrade
    if (redirectChain.some((u) => u.startsWith('https://')) && finalUrl.startsWith('http://')) {
      redirectStatus = 'high_risk';
      redirectEvidence.push('Redirect downgraded HTTPS to HTTP.');
      findings.push({ id: 'https_downgrade', category: 'redirect', severity: 'high', title: 'HTTPS to HTTP downgrade', evidence: [finalUrl], explanation: 'A secure link redirected to an insecure page.' });
    }
  } else {
    redirectEvidence.push('No redirects detected.');
  }

  // Deadline
  const { raw: deadlineRaw, iso: deadlineIso } = findDeadline(text);
  const now = new Date();
  const deadlineStatus = classifyDeadline(deadlineIso, now);
  const deadlineEvidence: string[] = [];
  if (deadlineRaw) {
    deadlineEvidence.push(`Extracted deadline text: "${deadlineRaw}"`);
    if (deadlineIso) deadlineEvidence.push(`Parsed date: ${new Date(deadlineIso).toUTCString()}`);
  } else {
    deadlineEvidence.push('No deadline statement found on the page.');
  }
  deadlineEvidence.push(`Status: ${deadlineStatus.toUpperCase()} (based on extracted text, not confirmed by official source).`);
  if (deadlineStatus === 'expired') {
    findings.push({ id: 'expired_deadline', category: 'deadline', severity: 'warning', title: 'Expired deadline', evidence: [deadlineRaw || ''], explanation: 'The opportunity appears to have a past deadline. Confirm with the official organization.' });
  }

  // Payment detection
  const paymentMentions: string[] = [];
  for (const phrase of PAYMENT_PHRASES) {
    if (lower.includes(phrase)) paymentMentions.push(phrase);
  }
  const paymentEvidence = paymentMentions.length
    ? paymentMentions.map((p) => `Found phrase: "${p}"`)
    : ['No suspicious payment phrases detected.'];
  let paymentStatus: CheckResult['status'] = paymentMentions.length ? 'warning' : 'passed';
  // escalate if combined with high-risk scam phrases
  const highPayment = paymentMentions.some((p) => ['send money before selection', 'mobile money', 'mpesa'].includes(p));
  if (highPayment) {
    paymentStatus = 'high_risk';
    findings.push({ id: 'payment_high_risk', category: 'payment', severity: 'high', title: 'High-risk payment request', evidence: paymentMentions, explanation: 'Requesting money via personal mobile money or before selection is a strong scam indicator.' });
  } else if (paymentMentions.length) {
    findings.push({ id: 'payment_warning', category: 'payment', severity: 'warning', title: 'Payment requirement detected', evidence: paymentMentions, explanation: 'The page mentions fees or payments. Fees alone do not prove fraud, but verify through the official organization before paying.' });
  }

  // Application form inspection
  const isGoogleForm = forms.some((f) => f.action.includes('docs.google.com/forms') || f.action.includes('forms.gle')) ||
    links.some((l) => l.href.includes('docs.google.com/forms') || l.href.includes('forms.gle'));
  const externalFormLinks = links.filter((l) => {
    try {
      return new URL(l.href).hostname !== hostname;
    } catch {
      return false;
    }
  });
  const applicationFormDestination = forms.length ? forms[0].action : (links.find((l) => /apply|application|register/i.test(l.text))?.href || null);
  const externalForm = Boolean(applicationFormDestination && new URL(applicationFormDestination).hostname !== hostname);
  const formEvidence: string[] = [];
  if (forms.length) formEvidence.push(`Found ${forms.length} form(s). First destination: ${applicationFormDestination}`);
  else formEvidence.push('No HTML forms detected.');
  if (isGoogleForm) formEvidence.push('Application uses Google Forms.');
  if (externalForm) formEvidence.push(`Application submits to external host: ${new URL(applicationFormDestination as string).hostname}`);
  let formStatus: CheckResult['status'] = 'passed';
  if (isGoogleForm) formStatus = 'warning'; // not fraud by default, but needs verification
  if (externalForm && !isGoogleForm) formStatus = 'warning';
  if (forms.length === 0 && !applicationFormDestination) formStatus = 'not_found';

  // Organization verification
  const orgEvidence: string[] = [];
  let orgStatus: CheckResult['status'] = 'not_found';
  if (siteName) orgEvidence.push(`Site name: ${siteName}`);
  if (title) orgEvidence.push(`Page title: ${title}`);
  if (emails.length) orgEvidence.push(`Contact emails: ${emails.join(', ')}`);
  // suspicious contact: free email providers for official org
  const freeProviders = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'aol.com'];
  const suspiciousEmails = emails.filter((e) => freeProviders.some((p) => e.toLowerCase().endsWith('@' + p)));
  if (suspiciousEmails.length && !hostname.endsWith('.gmail.com')) {
    orgStatus = 'warning';
    orgEvidence.push('Contact uses free email provider (e.g., Gmail/Yahoo) which is unusual for an official organization.');
    findings.push({ id: 'free_email_contact', category: 'organization', severity: 'warning', title: 'Free email provider contact', evidence: suspiciousEmails, explanation: 'Official organizations typically use a domain-based email address.' });
  }
  // WhatsApp-only
  if (lower.includes('whatsapp') && emails.length === 0 && phones.length === 0) {
    if (orgStatus === 'not_found') orgStatus = 'warning';
    orgEvidence.push('Only WhatsApp contact mentioned, no official email/phone.');
  }
  if (siteName || title) {
    if (orgStatus === 'not_found') orgStatus = 'passed';
  }
  if (orgEvidence.length === 0) orgEvidence.push('No organization identity information found on the page.');

  // Website authenticity (combination)
  let authenticityStatus: CheckResult['status'] = 'passed';
  const authenticityEvidence: string[] = [];
  if (title) authenticityEvidence.push(`Title: ${title}`);
  if (metaDescription) authenticityEvidence.push(`Description: ${metaDescription.slice(0, 200)}`);
  if (findings.some((f) => f.severity === 'high')) authenticityStatus = 'high_risk';
  else if (findings.some((f) => f.severity === 'warning')) authenticityStatus = 'warning';
  if (!title && !metaDescription) {
    authenticityStatus = 'not_found';
    authenticityEvidence.push('No title or description found.');
  }

  // Scam phrases
  for (const sp of SCAM_PHRASES) {
    if (lower.includes(sp.phrase)) {
      findings.push({
        id: `scam_${sp.phrase.replace(/\s+/g, '_')}`,
        category: 'scam_indicator',
        severity: sp.severity,
        title: sp.title,
        evidence: [sp.phrase],
        explanation: sp.explanation,
      });
    }
  }
  // Additional scam indicators: impersonation of known orgs? detect if hostname not containing org name but page title does? skip.

  // Urgency already in scam phrases. Sensitive info requests via form? check input fields
  const inputFields = (html.match(/<input[^>]*>/gi) || []).map((t) => t.toLowerCase());
  const sensitiveInputs = inputFields.filter((t) =>
    /password|otp|credit.?card|ssn|social.?security|bank/i.test(t)
  );
  if (sensitiveInputs.length) {
    findings.push({
      id: 'sensitive_form_fields',
      category: 'scam_indicator',
      severity: 'high',
      title: 'Form requests sensitive information',
      evidence: sensitiveInputs.slice(0, 5),
      explanation: 'The page contains form fields requesting passwords, OTPs, or financial/identity details.',
    });
  }

  // Build checks array in required order
  checks.push({ id: 'website_authenticity', label: 'Website authenticity', status: authenticityStatus, evidence: authenticityEvidence });
  checks.push({ id: 'https_status', label: 'HTTPS status', status: httpsStatus, evidence: httpsEvidence });
  checks.push({ id: 'domain_inspection', label: 'Domain inspection', status: domainStatus, evidence: domainFindings.length ? domainFindings : [`Domain: ${hostname}`] });
  checks.push({ id: 'redirect_inspection', label: 'Redirect inspection', status: redirectStatus, evidence: redirectEvidence });
  checks.push({ id: 'deadline_status', label: 'Deadline status', status: deadlineStatus === 'open' ? 'passed' : deadlineStatus === 'expired' ? 'warning' : deadlineStatus === 'not_stated' ? 'not_found' : 'unable', evidence: deadlineEvidence });
  checks.push({ id: 'payment_detection', label: 'Payment detection', status: paymentStatus, evidence: paymentEvidence });
  checks.push({ id: 'application_form', label: 'Application form inspection', status: formStatus, evidence: formEvidence });
  checks.push({ id: 'organization_verification', label: 'Organization verification', status: orgStatus, evidence: orgEvidence });

  const extracted: Extracted = {
    title,
    siteName,
    metaDescription,
    text: text.slice(0, 8000),
    emails,
    phones,
    deadlineRaw,
    deadlineIso,
    deadlineStatus,
    paymentMentions,
    applicationFormDestination,
    isGoogleForm,
    externalForm,
    contactInfo: [...emails, ...phones],
    opportunityTitle: title,
  };

  return { extracted, checks, findings };
}
