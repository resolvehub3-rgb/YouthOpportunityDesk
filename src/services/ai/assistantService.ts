import type { AiAssistResponse, Opportunity } from '../../types/domain';

export interface AiStatusResult {
  available: boolean;
  provider?: string;
}

export class AiUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiUnavailableError';
  }
}

export async function checkAiStatus(): Promise<AiStatusResult> {
  try {
    const res = await fetch('/api/ai/status');
    if (!res.ok) return { available: false };
    return (await res.json()) as AiStatusResult;
  } catch {
    return { available: false };
  }
}

export async function askOpportunityAssistant(params: {
  question: string;
  userBackground?: string;
  opportunity?: Opportunity | null;
}): Promise<AiAssistResponse> {
  const res = await fetch('/api/ai/assist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question: params.question,
      userBackground: params.userBackground,
      opportunity: params.opportunity
        ? {
            id: params.opportunity.id,
            title: params.opportunity.title,
            organization_name: params.opportunity.organization_name,
            category_name: params.opportunity.category?.name,
            opportunity_type: params.opportunity.opportunity_type,
            summary: params.opportunity.summary,
            description: params.opportunity.description,
            location: params.opportunity.location,
            delivery_mode: params.opportunity.delivery_mode,
            eligibility: params.opportunity.eligibility,
            age_requirements: params.opportunity.age_requirements,
            education_requirements: params.opportunity.education_requirements,
            qualifications: params.opportunity.qualifications,
            benefits: params.opportunity.benefits,
            funding_information: params.opportunity.funding_information,
            application_deadline: params.opportunity.application_deadline,
            source_url: params.opportunity.source_url,
            application_url: params.opportunity.application_url,
            verification_status: params.opportunity.verification_status,
            last_checked_at: params.opportunity.last_checked_at,
            is_demo: params.opportunity.is_demo,
          }
        : null,
    }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 503 || payload?.code === 'AI_UNAVAILABLE') {
      throw new AiUnavailableError(
        payload?.error ||
          'AI Opportunity Assistant is unavailable because AI credentials are not configured.'
      );
    }
    throw new Error(payload?.error || 'Unable to get a response from the AI Assistant.');
  }

  return payload as AiAssistResponse;
}
