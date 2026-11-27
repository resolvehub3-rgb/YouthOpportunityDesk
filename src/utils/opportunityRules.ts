import type {
  DashboardMetrics,
  DeliveryMode,
  Opportunity,
  OpportunityFormInput,
  OpportunityStatus,
  OpportunityType,
} from '../types/domain';

export const OPPORTUNITY_TYPE_LABELS: Record<OpportunityType, string> = {
  internship: 'Internship',
  scholarship: 'Scholarship',
  training: 'Education & Training',
  skills_development: 'Skills Development',
  grant: 'Funding & Grant',
  entrepreneurship: 'Entrepreneurship',
  employment: 'Employment',
  community_programme: 'Community Programme',
  workshop_event: 'Workshop & Event',
  other: 'Other',
};

export const DELIVERY_MODE_LABELS: Record<DeliveryMode, string> = {
  online: 'Online',
  in_person: 'In-Person',
  hybrid: 'Hybrid',
};

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function isValidHttpUrl(value: string): boolean {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isOpportunityActive(
  opp: Pick<Opportunity, 'status' | 'archived_at' | 'application_deadline'>,
  now: Date = new Date()
): boolean {
  if (opp.status !== 'published') return false;
  if (opp.archived_at) return false;
  const deadlineMs = new Date(opp.application_deadline).getTime();
  if (Number.isNaN(deadlineMs)) return false;
  return deadlineMs > now.getTime();
}

export function isOpportunityExpired(
  opp: Pick<Opportunity, 'status' | 'archived_at' | 'application_deadline'>,
  now: Date = new Date()
): boolean {
  if (opp.archived_at || opp.status === 'archived') return false;
  if (opp.status === 'expired') return true;
  if (opp.status === 'published') {
    const deadlineMs = new Date(opp.application_deadline).getTime();
    return !Number.isNaN(deadlineMs) && deadlineMs <= now.getTime();
  }
  return false;
}

export function getEffectiveStatus(
  opp: Pick<Opportunity, 'status' | 'archived_at' | 'application_deadline'>,
  now: Date = new Date()
): OpportunityStatus {
  if (opp.archived_at || opp.status === 'archived') return 'archived';
  if (opp.status === 'published') {
    const deadlineMs = new Date(opp.application_deadline).getTime();
    if (!Number.isNaN(deadlineMs) && deadlineMs <= now.getTime()) {
      return 'expired';
    }
  }
  return opp.status;
}

export function daysUntilDeadline(deadlineIso: string, now: Date = new Date()): number {
  const deadlineMs = new Date(deadlineIso).getTime();
  if (Number.isNaN(deadlineMs)) return 0;
  const diffMs = deadlineMs - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function isRecentlyChecked(
  lastCheckedAt: string | null,
  now: Date = new Date(),
  maxAgeDays = 30
): boolean {
  if (!lastCheckedAt) return false;
  const checkedMs = new Date(lastCheckedAt).getTime();
  if (Number.isNaN(checkedMs)) return false;
  const ageDays = (now.getTime() - checkedMs) / (1000 * 60 * 60 * 24);
  return ageDays >= 0 && ageDays <= maxAgeDays;
}

export function formatDisplayDate(isoString: string | null): string {
  if (!isoString) return 'Not recorded';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function computeDashboardMetrics(
  opportunities: Opportunity[],
  now: Date = new Date()
): DashboardMetrics {
  const metrics: DashboardMetrics = {
    total: opportunities.length,
    publishedActive: 0,
    draft: 0,
    verified: 0,
    needsReview: 0,
    expired: 0,
    archived: 0,
  };

  for (const opp of opportunities) {
    const effective = getEffectiveStatus(opp, now);
    if (effective === 'published') metrics.publishedActive += 1;
    if (effective === 'draft') metrics.draft += 1;
    if (effective === 'expired') metrics.expired += 1;
    if (effective === 'archived') metrics.archived += 1;
    if (opp.verification_status === 'verified') metrics.verified += 1;
    if (opp.verification_status === 'needs_review') metrics.needsReview += 1;
  }

  return metrics;
}

export function validateOpportunityForm(
  input: OpportunityFormInput
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.title || input.title.trim().length < 3) {
    errors.title = 'Title must be at least 3 characters.';
  }
  if (!input.organization_name || input.organization_name.trim().length < 2) {
    errors.organization_name = 'Organization name is required.';
  }
  if (!input.category_id) {
    errors.category_id = 'Please select a category.';
  }
  if (!input.summary || input.summary.trim().length < 10) {
    errors.summary = 'Short summary must be at least 10 characters.';
  }
  if (!input.description || input.description.trim().length < 20) {
    errors.description = 'Full description must be at least 20 characters.';
  }
  if (!input.location || input.location.trim().length < 2) {
    errors.location = 'Location is required.';
  }
  if (!input.eligibility || input.eligibility.trim().length < 5) {
    errors.eligibility = 'Eligibility requirements are required.';
  }
  if (!input.application_deadline) {
    errors.application_deadline = 'Application deadline is required.';
  } else {
    const parsed = new Date(input.application_deadline);
    if (Number.isNaN(parsed.getTime())) {
      errors.application_deadline = 'Please enter a valid deadline date.';
    }
  }
  if (!isValidHttpUrl(input.application_url)) {
    errors.application_url = 'Enter a valid official application URL starting with https:// or http://.';
  }
  if (!isValidHttpUrl(input.source_url)) {
    errors.source_url = 'Enter a valid official source URL starting with https:// or http://.';
  }
  if (input.is_demo && input.verification_status === 'verified') {
    errors.verification_status =
      'Demonstration records cannot be marked as Verified.';
  }
  if (
    input.verification_status === 'verified' &&
    !input.verification_notes.trim()
  ) {
    errors.verification_notes =
      'Verification notes are required when marking an opportunity as Verified.';
  }

  return errors;
}
