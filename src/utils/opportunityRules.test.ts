import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardMetrics,
  daysUntilDeadline,
  getEffectiveStatus,
  isOpportunityActive,
  isOpportunityExpired,
  isRecentlyChecked,
  isValidHttpUrl,
  slugify,
  validateOpportunityForm,
} from './opportunityRules';
import type { Opportunity, OpportunityFormInput } from '../types/domain';

function makeOpp(overrides: Partial<Opportunity> = {}): Opportunity {
  return {
    id: 'opp-1',
    title: 'Graduate Engineering Internship',
    slug: 'graduate-engineering-internship',
    organization_name: 'National Grid Tech',
    category_id: 'cat-1',
    opportunity_type: 'internship',
    summary: 'Paid 12-week technical internship for recent graduates.',
    description: 'Comprehensive 12-week engineering placement with mentorship and hands-on lab rotation.',
    location: 'Accra, Ghana',
    delivery_mode: 'hybrid',
    eligibility: 'Recent STEM graduates aged 18-26.',
    age_requirements: '18-26',
    education_requirements: 'Bachelor degree in Engineering or CS',
    qualifications: 'Strong problem-solving skills',
    benefits: 'Monthly stipend and mentorship',
    funding_information: 'Stipend provided',
    application_deadline: '2026-12-31T23:59:59.000Z',
    application_url: 'https://example.org/apply',
    source_url: 'https://example.org/source',
    verification_status: 'verified',
    verification_notes: 'Confirmed directly on official organization portal.',
    last_checked_at: '2026-11-20T10:00:00.000Z',
    verified_by: 'editor-1',
    status: 'published',
    is_demo: false,
    published_at: '2026-11-01T10:00:00.000Z',
    created_by: 'editor-1',
    created_at: '2026-11-01T10:00:00.000Z',
    updated_at: '2026-11-01T10:00:00.000Z',
    archived_at: null,
    ...overrides,
  };
}

test('isOpportunityActive enforces published, unarchived, and future deadline', () => {
  const now = new Date('2026-11-27T12:00:00.000Z');
  assert.equal(isOpportunityActive(makeOpp(), now), true);
  assert.equal(
    isOpportunityActive(makeOpp({ application_deadline: '2026-11-26T12:00:00.000Z' }), now),
    false
  );
  assert.equal(
    isOpportunityActive(makeOpp({ archived_at: '2026-11-10T00:00:00.000Z' }), now),
    false
  );
  assert.equal(isOpportunityActive(makeOpp({ status: 'draft' }), now), false);
  assert.equal(isOpportunityActive(makeOpp({ status: 'unpublished' }), now), false);
});

test('getEffectiveStatus transitions overdue published listings to expired', () => {
  const now = new Date('2026-11-27T12:00:00.000Z');
  assert.equal(
    getEffectiveStatus(makeOpp({ application_deadline: '2026-11-20T00:00:00.000Z' }), now),
    'expired'
  );
  assert.equal(
    isOpportunityExpired(makeOpp({ application_deadline: '2026-11-20T00:00:00.000Z' }), now),
    true
  );
  assert.equal(
    getEffectiveStatus(makeOpp({ archived_at: '2026-11-21T00:00:00.000Z' }), now),
    'archived'
  );
});

test('daysUntilDeadline and isRecentlyChecked compute accurate day boundaries', () => {
  const now = new Date('2026-11-27T00:00:00.000Z');
  assert.equal(daysUntilDeadline('2026-11-30T00:00:00.000Z', now), 3);
  assert.equal(isRecentlyChecked('2026-11-15T00:00:00.000Z', now, 30), true);
  assert.equal(isRecentlyChecked('2026-09-01T00:00:00.000Z', now, 30), false);
  assert.equal(isRecentlyChecked(null, now, 30), false);
});

test('slugify and isValidHttpUrl sanitize and validate safely', () => {
  assert.equal(slugify('Youth Tech Grant 2027!'), 'youth-tech-grant-2027');
  assert.equal(isValidHttpUrl('https://opportunities.gov/apply'), true);
  assert.equal(isValidHttpUrl('http://example.org'), true);
  assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
  assert.equal(isValidHttpUrl('data:text/html,test'), false);
  assert.equal(isValidHttpUrl('not-a-url'), false);
});

test('validateOpportunityForm catches missing verification notes and demo verified violation', () => {
  const baseInput: OpportunityFormInput = {
    title: 'Youth Innovation Grant',
    organization_name: 'Civic Foundation',
    category_id: 'cat-5',
    opportunity_type: 'grant',
    summary: 'Funding support for community youth initiatives.',
    description: 'Detailed funding programme providing micro-grants and project coaching for young leaders.',
    location: 'Kumasi, Ghana',
    delivery_mode: 'in_person',
    eligibility: 'Youth aged 18-30 leading registered community projects.',
    age_requirements: '18-30',
    education_requirements: '',
    qualifications: '',
    benefits: 'Grant award',
    funding_information: 'Up to GHS 10,000',
    application_deadline: '2026-12-20T23:59',
    application_url: 'https://civic.org/apply',
    source_url: 'https://civic.org/news',
    verification_status: 'verified',
    verification_notes: '',
    last_checked_at: '2026-11-27',
    status: 'draft',
    is_demo: true,
  };

  const errors = validateOpportunityForm(baseInput);
  assert.ok(errors.verification_status);
  assert.ok(errors.verification_notes);

  const validErrors = validateOpportunityForm({
    ...baseInput,
    is_demo: false,
    verification_notes: 'Verified against official press release.',
  });
  assert.deepEqual(validErrors, {});
});

test('computeDashboardMetrics counts active, draft, expired, archived, and verification states accurately', () => {
  const now = new Date('2026-11-27T12:00:00.000Z');
  const empty = computeDashboardMetrics([], now);
  assert.equal(empty.total, 0);
  assert.equal(empty.publishedActive, 0);

  const sample = [
    makeOpp({ id: '1', status: 'published', verification_status: 'verified' }),
    makeOpp({
      id: '2',
      status: 'published',
      application_deadline: '2026-11-01T00:00:00.000Z',
      verification_status: 'needs_review',
    }),
    makeOpp({ id: '3', status: 'draft', verification_status: 'unverified' }),
    makeOpp({
      id: '4',
      status: 'archived',
      archived_at: '2026-11-05T00:00:00.000Z',
      verification_status: 'verified',
    }),
  ];

  const metrics = computeDashboardMetrics(sample, now);
  assert.equal(metrics.total, 4);
  assert.equal(metrics.publishedActive, 1);
  assert.equal(metrics.expired, 1);
  assert.equal(metrics.draft, 1);
  assert.equal(metrics.archived, 1);
  assert.equal(metrics.verified, 2);
  assert.equal(metrics.needsReview, 1);
});
