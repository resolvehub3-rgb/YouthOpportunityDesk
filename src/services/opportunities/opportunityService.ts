import type { RealtimeChannel } from '@supabase/supabase-js';
import type {
  AuditLog,
  Category,
  Opportunity,
  OpportunityFilters,
  OpportunityFormInput,
  OpportunityStatus,
  OpportunityVerificationLog,
  VerificationStatus,
} from '../../types/domain';
import { slugify } from '../../utils/opportunityRules';
import { getSupabaseClient } from '../supabase/client';

export const DEFAULT_CATEGORIES: Array<Pick<Category, 'name' | 'slug' | 'description' | 'icon' | 'display_order'>> = [
  { name: 'Internships', slug: 'internships', description: 'Structured workplace placements and early-career internships.', icon: 'briefcase', display_order: 1 },
  { name: 'Scholarships', slug: 'scholarships', description: 'Academic scholarships, fellowships, and tuition awards.', icon: 'graduation-cap', display_order: 2 },
  { name: 'Education and Training', slug: 'education-and-training', description: 'Formal courses, bootcamps, and accredited learning programmes.', icon: 'book-open', display_order: 3 },
  { name: 'Skills Development', slug: 'skills-development', description: 'Technical, digital, vocational, and leadership skill tracks.', icon: 'wrench', display_order: 4 },
  { name: 'Funding and Grants', slug: 'funding-and-grants', description: 'Non-repayable grants, seed stipends, and project funding.', icon: 'coins', display_order: 5 },
  { name: 'Entrepreneurship', slug: 'entrepreneurship', description: 'Incubators, accelerators, and youth venture support.', icon: 'rocket', display_order: 6 },
  { name: 'Employment', slug: 'employment', description: 'Entry-level jobs, graduate trainee roles, and apprenticeships.', icon: 'users', display_order: 7 },
  { name: 'Community Programmes', slug: 'community-programmes', description: 'Civic fellowships, volunteering, and local impact initiatives.', icon: 'heart-handshake', display_order: 8 },
  { name: 'Workshops and Events', slug: 'workshops-and-events', description: 'Conferences, career fairs, hackathons, and short workshops.', icon: 'calendar', display_order: 9 },
  { name: 'Other Opportunities', slug: 'other-opportunities', description: 'Additional credible development opportunities for young people.', icon: 'grid', display_order: 10 },
];

function requireClient() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect.'
    );
  }
  return client;
}

export async function fetchCategories(): Promise<Category[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Category[];
}

export async function fetchCategoryBySlug(slug: string): Promise<Category | null> {
  const client = requireClient();
  const { data, error } = await client
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as Category | null) ?? null;
}

export async function fetchActiveOpportunities(
  filters: OpportunityFilters = {}
): Promise<{ items: Opportunity[]; total: number }> {
  const client = requireClient();
  const nowIso = new Date().toISOString();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.max(1, Math.min(50, filters.pageSize ?? 12));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = client
    .from('opportunities')
    .select('*, category:categories(*)', { count: 'exact' })
    .eq('status', 'published')
    .is('archived_at', null)
    .gt('application_deadline', nowIso);

  if (filters.categoryId) {
    query = query.eq('category_id', filters.categoryId);
  }

  if (filters.opportunityType) {
    query = query.eq('opportunity_type', filters.opportunityType);
  }

  if (filters.location?.trim()) {
    query = query.ilike('location', `%${filters.location.trim()}%`);
  }

  if (filters.eligibility?.trim()) {
    query = query.ilike('eligibility', `%${filters.eligibility.trim()}%`);
  }

  if (filters.deadlineWindow && filters.deadlineWindow !== 'all') {
    const daysMap: Record<'7d' | '30d' | '90d', number> = {
      '7d': 7,
      '30d': 30,
      '90d': 90,
    };
    const cutoff = new Date(
      Date.now() + daysMap[filters.deadlineWindow] * 24 * 60 * 60 * 1000
    ).toISOString();
    query = query.lte('application_deadline', cutoff);
  }

  if (filters.query?.trim()) {
    const q = filters.query.trim().replace(/[,%]/g, '');
    query = query.or(
      `title.ilike.%${q}%,organization_name.ilike.%${q}%,summary.ilike.%${q}%,description.ilike.%${q}%,eligibility.ilike.%${q}%`
    );
  }

  if (filters.sort === 'closing_soon') {
    query = query.order('application_deadline', { ascending: true });
  } else {
    query = query.order('published_at', { ascending: false, nullsFirst: false });
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw new Error(error.message);

  return {
    items: (data ?? []) as Opportunity[],
    total: count ?? 0,
  };
}

export async function fetchUpcomingDeadlines(limit = 5): Promise<Opportunity[]> {
  const client = requireClient();
  const nowIso = new Date().toISOString();
  const { data, error } = await client
    .from('opportunities')
    .select('*, category:categories(*)')
    .eq('status', 'published')
    .is('archived_at', null)
    .gt('application_deadline', nowIso)
    .order('application_deadline', { ascending: true })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []) as Opportunity[];
}

export async function fetchOpportunityBySlug(slug: string): Promise<Opportunity | null> {
  const client = requireClient();
  const nowIso = new Date().toISOString();
  const { data, error } = await client
    .from('opportunities')
    .select('*, category:categories(*)')
    .eq('slug', slug)
    .eq('status', 'published')
    .is('archived_at', null)
    .gt('application_deadline', nowIso)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as Opportunity | null) ?? null;
}

export async function fetchSavedOpportunitiesLive(ids: string[]): Promise<Opportunity[]> {
  if (ids.length === 0) return [];
  const client = requireClient();
  const { data, error } = await client.rpc('get_saved_opportunities_status', {
    opp_ids: ids,
  });

  if (error) throw new Error(error.message);
  return (data ?? []) as Opportunity[];
}

// --- Admin / Editor Operations ---

export async function fetchAllOpportunitiesAdmin(): Promise<Opportunity[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('opportunities')
    .select('*, category:categories(*)')
    .order('updated_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Opportunity[];
}

export async function fetchOpportunityByIdAdmin(id: string): Promise<Opportunity | null> {
  const client = requireClient();
  const { data, error } = await client
    .from('opportunities')
    .select('*, category:categories(*)')
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as Opportunity | null) ?? null;
}

async function insertAuditLog(params: {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
}) {
  const client = requireClient();
  await client.from('audit_logs').insert({
    actor_id: params.actorId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId,
    description: params.description,
  });
}

export async function createOpportunity(
  input: OpportunityFormInput,
  editorId: string
): Promise<Opportunity> {
  const client = requireClient();
  const baseSlug = slugify(input.title) || 'opportunity';
  const uniqueSuffix = Date.now().toString(36).slice(-4);
  const slug = `${baseSlug}-${uniqueSuffix}`;
  const nowIso = new Date().toISOString();

  const payload = {
    title: input.title.trim(),
    slug,
    organization_name: input.organization_name.trim(),
    category_id: input.category_id,
    opportunity_type: input.opportunity_type,
    summary: input.summary.trim(),
    description: input.description.trim(),
    location: input.location.trim(),
    delivery_mode: input.delivery_mode,
    eligibility: input.eligibility.trim(),
    age_requirements: input.age_requirements.trim() || null,
    education_requirements: input.education_requirements.trim() || null,
    qualifications: input.qualifications.trim() || null,
    benefits: input.benefits.trim() || null,
    funding_information: input.funding_information.trim() || null,
    application_deadline: new Date(input.application_deadline).toISOString(),
    application_url: input.application_url.trim(),
    source_url: input.source_url.trim(),
    verification_status: input.is_demo ? 'unverified' : input.verification_status,
    verification_notes: input.verification_notes.trim() || null,
    last_checked_at: input.last_checked_at
      ? new Date(input.last_checked_at).toISOString()
      : nowIso,
    verified_by: input.verification_status === 'verified' && !input.is_demo ? editorId : null,
    status: input.status,
    is_demo: input.is_demo,
    published_at: input.status === 'published' ? nowIso : null,
    created_by: editorId,
    archived_at: input.status === 'archived' ? nowIso : null,
  };

  const { data, error } = await client
    .from('opportunities')
    .insert(payload)
    .select('*, category:categories(*)')
    .single();

  if (error) throw new Error(error.message);

  const created = data as Opportunity;

  if (created.verification_status !== 'unverified') {
    await client.from('opportunity_verification_logs').insert({
      opportunity_id: created.id,
      editor_id: editorId,
      previous_status: 'unverified',
      new_status: created.verification_status,
      source_checked: created.source_url,
      notes: created.verification_notes,
    });
  }

  await insertAuditLog({
    actorId: editorId,
    action: created.status === 'published' ? 'CREATE_AND_PUBLISH' : 'CREATE_DRAFT',
    entityType: 'opportunity',
    entityId: created.id,
    description: `Created opportunity "${created.title}" (${created.status})`,
  });

  return created;
}

export async function updateOpportunity(
  id: string,
  input: OpportunityFormInput,
  editorId: string,
  previous?: Opportunity | null
): Promise<Opportunity> {
  const client = requireClient();
  const nowIso = new Date().toISOString();

  const effectiveVerificationStatus: VerificationStatus = input.is_demo
    ? 'unverified'
    : input.verification_status;

  const payload = {
    title: input.title.trim(),
    organization_name: input.organization_name.trim(),
    category_id: input.category_id,
    opportunity_type: input.opportunity_type,
    summary: input.summary.trim(),
    description: input.description.trim(),
    location: input.location.trim(),
    delivery_mode: input.delivery_mode,
    eligibility: input.eligibility.trim(),
    age_requirements: input.age_requirements.trim() || null,
    education_requirements: input.education_requirements.trim() || null,
    qualifications: input.qualifications.trim() || null,
    benefits: input.benefits.trim() || null,
    funding_information: input.funding_information.trim() || null,
    application_deadline: new Date(input.application_deadline).toISOString(),
    application_url: input.application_url.trim(),
    source_url: input.source_url.trim(),
    verification_status: effectiveVerificationStatus,
    verification_notes: input.verification_notes.trim() || null,
    last_checked_at: input.last_checked_at
      ? new Date(input.last_checked_at).toISOString()
      : nowIso,
    verified_by: effectiveVerificationStatus === 'verified' ? editorId : null,
    status: input.status,
    is_demo: input.is_demo,
    published_at:
      input.status === 'published'
        ? previous?.published_at || nowIso
        : previous?.published_at || null,
    archived_at: input.status === 'archived' ? previous?.archived_at || nowIso : null,
  };

  const { data, error } = await client
    .from('opportunities')
    .update(payload)
    .eq('id', id)
    .select('*, category:categories(*)')
    .single();

  if (error) throw new Error(error.message);
  const updated = data as Opportunity;

  if (previous && previous.verification_status !== updated.verification_status) {
    await client.from('opportunity_verification_logs').insert({
      opportunity_id: updated.id,
      editor_id: editorId,
      previous_status: previous.verification_status,
      new_status: updated.verification_status,
      source_checked: updated.source_url,
      notes: updated.verification_notes,
    });
  }

  await insertAuditLog({
    actorId: editorId,
    action: 'UPDATE_OPPORTUNITY',
    entityType: 'opportunity',
    entityId: updated.id,
    description: `Updated opportunity "${updated.title}" (status: ${updated.status})`,
  });

  return updated;
}

export async function updateOpportunityStatus(
  opp: Opportunity,
  nextStatus: OpportunityStatus,
  editorId: string
): Promise<Opportunity> {
  const client = requireClient();
  const nowIso = new Date().toISOString();

  const patch: Record<string, unknown> = {
    status: nextStatus,
  };

  if (nextStatus === 'published') {
    patch.published_at = opp.published_at || nowIso;
    patch.archived_at = null;
  } else if (nextStatus === 'archived') {
    patch.archived_at = nowIso;
  } else if (nextStatus === 'unpublished' || nextStatus === 'draft') {
    patch.archived_at = null;
  }

  const { data, error } = await client
    .from('opportunities')
    .update(patch)
    .eq('id', opp.id)
    .select('*, category:categories(*)')
    .single();

  if (error) throw new Error(error.message);

  await insertAuditLog({
    actorId: editorId,
    action: `STATUS_${nextStatus.toUpperCase()}`,
    entityType: 'opportunity',
    entityId: opp.id,
    description: `Changed status of "${opp.title}" from ${opp.status} to ${nextStatus}`,
  });

  return data as Opportunity;
}

export async function verifyOpportunity(
  opp: Opportunity,
  newStatus: VerificationStatus,
  sourceUrl: string,
  notes: string,
  editorId: string
): Promise<Opportunity> {
  if (opp.is_demo && newStatus === 'verified') {
    throw new Error('Demonstration records cannot be marked as Verified.');
  }

  const client = requireClient();
  const nowIso = new Date().toISOString();

  const { data, error } = await client
    .from('opportunities')
    .update({
      verification_status: newStatus,
      source_url: sourceUrl.trim(),
      verification_notes: notes.trim() || null,
      last_checked_at: nowIso,
      verified_by: newStatus === 'verified' ? editorId : null,
    })
    .eq('id', opp.id)
    .select('*, category:categories(*)')
    .single();

  if (error) throw new Error(error.message);

  const { error: logError } = await client.from('opportunity_verification_logs').insert({
    opportunity_id: opp.id,
    editor_id: editorId,
    previous_status: opp.verification_status,
    new_status: newStatus,
    source_checked: sourceUrl.trim(),
    notes: notes.trim() || null,
    checked_at: nowIso,
  });

  if (logError) throw new Error(logError.message);

  await insertAuditLog({
    actorId: editorId,
    action: 'VERIFY_OPPORTUNITY',
    entityType: 'opportunity',
    entityId: opp.id,
    description: `Updated verification for "${opp.title}" to ${newStatus}`,
  });

  return data as Opportunity;
}

export async function fetchVerificationLogs(
  opportunityId?: string
): Promise<OpportunityVerificationLog[]> {
  const client = requireClient();
  let query = client
    .from('opportunity_verification_logs')
    .select('*, editor:profiles(id, full_name, email)')
    .order('checked_at', { ascending: false })
    .limit(50);

  if (opportunityId) {
    query = query.eq('opportunity_id', opportunityId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as OpportunityVerificationLog[];
}

export async function fetchAuditLogs(limit = 25): Promise<AuditLog[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('audit_logs')
    .select('*, actor:profiles(id, full_name, email)')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []) as AuditLog[];
}

export async function runAutoExpireSweep(): Promise<number> {
  const client = requireClient();
  const { data, error } = await client.rpc('expire_overdue_opportunities');
  if (error) throw new Error(error.message);
  return typeof data === 'number' ? data : 0;
}

export function subscribeToOpportunities(
  onChange: () => void
): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};

  const channel: RealtimeChannel = client
    .channel(`opportunities-realtime-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'opportunities' },
      () => {
        onChange();
      }
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
