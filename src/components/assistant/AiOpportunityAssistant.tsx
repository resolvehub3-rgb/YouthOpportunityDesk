import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  HelpCircle,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type { AiAssistResponse, Opportunity } from '../../types/domain';
import {
  AiUnavailableError,
  askOpportunityAssistant,
  checkAiStatus,
} from '../../services/ai/assistantService';

const QUICK_PROMPTS_OPPORTUNITY = [
  'Am I eligible for this opportunity?',
  'Can you explain the requirements in simple English?',
  'What is the application deadline and how do I apply?',
  'What does this opportunity offer?',
];

const QUICK_PROMPTS_GENERAL = [
  'How do I check if an opportunity is genuine?',
  'What does Verified Source mean on Youth Opportunity Desk?',
  'How do I track upcoming deadlines without an account?',
];

export function AiOpportunityAssistant({
  opportunity = null,
  compact = false,
}: {
  opportunity?: Opportunity | null;
  compact?: boolean;
}) {
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [question, setQuestion] = useState('');
  const [userBackground, setUserBackground] = useState('');
  const [showBackground, setShowBackground] = useState(Boolean(opportunity));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<AiAssistResponse | null>(null);

  useEffect(() => {
    let active = true;
    checkAiStatus().then((status) => {
      if (active) setAiAvailable(status.available);
    });
    return () => {
      active = false;
    };
  }, []);

  async function submitQuestion(text: string) {
    const trimmed = text.trim();
    if (trimmed.length < 3) {
      setError('Please enter a question of at least 3 characters.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await askOpportunityAssistant({
        question: trimmed,
        userBackground: userBackground.trim() || undefined,
        opportunity,
      });
      setResponse(result);
    } catch (err) {
      if (err instanceof AiUnavailableError) {
        setAiAvailable(false);
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the AI Assistant right now.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitQuestion(question);
  }

  const prompts = opportunity ? QUICK_PROMPTS_OPPORTUNITY : QUICK_PROMPTS_GENERAL;

  return (
    <section
      aria-labelledby="ai-assistant-heading"
      className={`rounded-xl border border-emerald-200 bg-emerald-50/40 ${
        compact ? 'p-5' : 'p-6'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-emerald-400">
          <Bot className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2
            id="ai-assistant-heading"
            className="font-display text-base font-bold text-navy-900"
          >
            AI Opportunity Assistant
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
            {opportunity
              ? `Ask questions about "${opportunity.title}". Answers are grounded strictly in the listed details.`
              : 'Ask questions about eligibility, requirements, or how Youth Opportunity Desk verifies listings.'}
          </p>
        </div>
      </div>

      {aiAvailable === false && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-start gap-2.5"
        >
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
          <div>
            <p className="font-semibold">AI Assistant Unavailable</p>
            <p className="mt-1 leading-relaxed text-amber-800">
              Server-side AI credentials (<code className="font-mono">GEMINI_API_KEY</code>) are not currently configured. All opportunity listings, eligibility details, deadlines, and official provider links remain fully accessible.
            </p>
          </div>
        </div>
      )}

      {/* Quick question buttons */}
      <div className="mt-4 flex flex-wrap gap-2">
        {prompts.map((promptText) => (
          <button
            key={promptText}
            type="button"
            disabled={loading || aiAvailable === false}
            onClick={() => {
              setQuestion(promptText);
              void submitQuestion(promptText);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:border-emerald-400 hover:text-emerald-800 disabled:opacity-50 transition-colors"
          >
            {promptText}
          </button>
        ))}
      </div>

      <form onSubmit={handleFormSubmit} className="mt-4 space-y-3">
        {opportunity && (
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="ai-user-background"
                className="block text-xs font-medium text-slate-700"
              >
                Your background (optional — do not enter IDs or sensitive records)
              </label>
              <button
                type="button"
                onClick={() => setShowBackground((v) => !v)}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
              >
                {showBackground ? 'Hide' : 'Add background'}
              </button>
            </div>
            {showBackground && (
              <textarea
                id="ai-user-background"
                rows={2}
                value={userBackground}
                onChange={(e) => setUserBackground(e.target.value)}
                placeholder="Example: I am 24 years old, live in Ghana, and completed a BSc in Computer Science."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
              />
            )}
          </div>
        )}

        <div>
          <label
            htmlFor="ai-question-input"
            className="block text-xs font-medium text-slate-700"
          >
            Ask a question
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="ai-question-input"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={loading || aiAvailable === false}
              placeholder="Ask about eligibility, qualifications, or steps to apply..."
              className="flex-1 min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none disabled:bg-slate-100"
            />
            <button
              type="submit"
              disabled={loading || aiAvailable === false}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:bg-slate-300 transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{loading ? 'Checking...' : 'Ask'}</span>
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {response && (
        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4 space-y-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              Assistant Guidance (Based on Listing Details)
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-800 whitespace-pre-line">
              {response.answer}
            </p>
          </div>

          {response.summaryPoints.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-navy-900">Key Listing Facts</p>
              <ul className="mt-1.5 space-y-1 text-xs text-slate-700 list-disc pl-4">
                {response.summaryPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          )}

          {response.eligibilityAssessment && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              {response.eligibilityAssessment.met.length > 0 && (
                <div className="rounded-lg bg-emerald-50/70 p-3">
                  <p className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Appears to Meet</span>
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-emerald-900 list-disc pl-4">
                    {response.eligibilityAssessment.met.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {response.eligibilityAssessment.notMet.length > 0 && (
                <div className="rounded-lg bg-red-50/70 p-3">
                  <p className="text-xs font-semibold text-red-800 flex items-center gap-1.5">
                    <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Appears Not Met</span>
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-red-900 list-disc pl-4">
                    {response.eligibilityAssessment.notMet.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {response.eligibilityAssessment.undetermined.length > 0 && (
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Cannot Be Determined</span>
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-700 list-disc pl-4">
                    {response.eligibilityAssessment.undetermined.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {response.eligibilityAssessment.checkWithProvider.length > 0 && (
                <div className="rounded-lg bg-amber-50/70 p-3">
                  <p className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Confirm With Provider</span>
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-amber-900 list-disc pl-4">
                    {response.eligibilityAssessment.checkWithProvider.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {response.missingInformation.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold text-slate-800">
                Not Specified in This Listing
              </p>
              <ul className="mt-1 space-y-0.5 text-xs text-slate-600 list-disc pl-4">
                {response.missingInformation.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-xs text-slate-500 border-t border-slate-100 pt-2.5">
            {response.disclaimer}
          </p>
        </div>
      )}
    </section>
  );
}
