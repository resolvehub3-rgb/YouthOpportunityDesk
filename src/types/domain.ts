export type UserRole = 'admin' | 'editor';

export type OpportunityStatus =
  | 'draft'
  | 'published'
  | 'expired'
  | 'archived'
  | 'unpublished';

export type VerificationStatus = 'verified' | 'needs_review' | 'unverified';

export type DeliveryMode = 'in_person' | 'online' | 'hybrid';

export type OpportunityType =
  | 'internship'
  | 'scholarship'
  | 'training'
  | 'skills_development'
  | 'grant'
  | 'entrepreneurship'
  | 'employment'
  | 'community_programme'
  | 'workshop_event'
  | 'other';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Opportunity {
  id: string;
  title: string;
  slug: string;
  organization_name: string;
  category_id: string;
  opportunity_type: OpportunityType;
  summary: string;
  description: string;
  location: string;
  delivery_mode: DeliveryMode;
  eligibility: string;
  age_requirements: string | null;
  education_requirements: string | null;
  qualifications: string | null;
  benefits: string | null;
  funding_information: string | null;
  application_deadline: string;
  application_url: string;
  source_url: string;
  verification_status: VerificationStatus;
  verification_notes: string | null;
  last_checked_at: string | null;
  verified_by: string | null;
  status: OpportunityStatus;
  is_demo: boolean;
  published_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
  category?: Category | null;
  verifier?: Pick<Profile, 'id' | 'full_name' | 'role'> | null;
}

export interface OpportunityFormInput {
  title: string;
  organization_name: string;
  category_id: string;
  opportunity_type: OpportunityType;
  summary: string;
  description: string;
  location: string;
  delivery_mode: DeliveryMode;
  eligibility: string;
  age_requirements: string;
  education_requirements: string;
  qualifications: string;
  benefits: string;
  funding_information: string;
  application_deadline: string;
  application_url: string;
  source_url: string;
  verification_status: VerificationStatus;
  verification_notes: string;
  last_checked_at: string;
  status: OpportunityStatus;
  is_demo: boolean;
}

export interface OpportunityVerificationLog {
  id: string;
  opportunity_id: string;
  editor_id: string;
  previous_status: VerificationStatus;
  new_status: VerificationStatus;
  source_checked: string;
  notes: string | null;
  checked_at: string;
  editor?: Pick<Profile, 'id' | 'full_name' | 'email'> | null;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  description: string;
  created_at: string;
  actor?: Pick<Profile, 'id' | 'full_name' | 'email'> | null;
}

export interface SavedBookmark {
  id: string;
  slug: string;
  title: string;
  organization_name: string;
  application_deadline: string;
  saved_at: string;
}

export interface DashboardMetrics {
  total: number;
  publishedActive: number;
  draft: number;
  verified: number;
  needsReview: number;
  expired: number;
  archived: number;
}

export interface OpportunityFilters {
  query?: string;
  categorySlug?: string;
  categoryId?: string;
  location?: string;
  eligibility?: string;
  opportunityType?: OpportunityType | '';
  deadlineWindow?: 'all' | '7d' | '30d' | '90d';
  sort?: 'newest' | 'closing_soon';
  page?: number;
  pageSize?: number;
}

export interface AiAssistResponse {
  answer: string;
  summaryPoints: string[];
  eligibilityAssessment?: {
    met: string[];
    notMet: string[];
    undetermined: string[];
    checkWithProvider: string[];
  };
  missingInformation: string[];
  disclaimer: string;
}
