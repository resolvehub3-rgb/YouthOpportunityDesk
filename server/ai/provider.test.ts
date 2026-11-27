import test from 'node:test';
import assert from 'node:assert/strict';
import { buildOpportunityContext, GeminiAiProvider, validateAssistRequest } from './provider';

test('validateAssistRequest enforces question validation and extracts opportunity context', () => {
  assert.equal(validateAssistRequest(null).valid, false);
  assert.equal(validateAssistRequest({ question: 'hi' }).valid, false);

  const valid = validateAssistRequest({
    question: 'Am I eligible for this fellowship?',
    userBackground: 'I am 23 years old in Ghana with a BSc.',
    opportunity: {
      title: 'Civic Data Fellowship',
      organization_name: 'Open Data Institute',
      description: '6-month remote fellowship for young analysts.',
      eligibility: 'Ages 20-28 residing in Africa.',
      application_deadline: '2026-12-31T23:59:59Z',
      source_url: 'https://example.org/info',
      application_url: 'https://example.org/apply',
      verification_status: 'verified',
    },
  });

  assert.equal(valid.valid, true);
  assert.equal(valid.data?.opportunity?.title, 'Civic Data Fellowship');
});

test('buildOpportunityContext explicitly marks missing listing fields', () => {
  const ctx = buildOpportunityContext({
    title: 'Skills Bootcamp',
    organization_name: 'Tech Youth',
    description: 'Intensive 8-week coding bootcamp.',
    eligibility: 'Youth aged 18-25.',
    application_deadline: '2026-12-15T00:00:00Z',
    source_url: 'https://example.org/source',
    application_url: 'https://example.org/apply',
    verification_status: 'needs_review',
    age_requirements: null,
    funding_information: null,
  });

  assert.match(ctx, /Age Requirements: NOT PROVIDED IN LISTING/);
  assert.match(ctx, /Funding Information: NOT PROVIDED IN LISTING/);
});

test('GeminiAiProvider reports unconfigured when API key is missing', () => {
  const provider = new GeminiAiProvider(undefined);
  assert.equal(provider.isConfigured(), false);
});
