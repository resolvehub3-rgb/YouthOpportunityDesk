-- Youth Opportunity Desk: Initial Database Schema
-- Enables UUID generation and sets up core domain tables with strict integrity constraints.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles (authorized editors & administrators)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('admin', 'editor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Categories (manageable taxonomy without code changes)
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  icon TEXT NOT NULL DEFAULT 'folder',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Opportunities (core listings table)
CREATE TABLE IF NOT EXISTS public.opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 3),
  slug TEXT NOT NULL UNIQUE,
  organization_name TEXT NOT NULL CHECK (char_length(trim(organization_name)) >= 2),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  opportunity_type TEXT NOT NULL CHECK (
    opportunity_type IN (
      'internship',
      'scholarship',
      'training',
      'skills_development',
      'grant',
      'entrepreneurship',
      'employment',
      'community_programme',
      'workshop_event',
      'other'
    )
  ),
  summary TEXT NOT NULL CHECK (char_length(trim(summary)) >= 10),
  description TEXT NOT NULL CHECK (char_length(trim(description)) >= 20),
  location TEXT NOT NULL,
  delivery_mode TEXT NOT NULL DEFAULT 'online' CHECK (delivery_mode IN ('in_person', 'online', 'hybrid')),
  eligibility TEXT NOT NULL,
  age_requirements TEXT,
  education_requirements TEXT,
  qualifications TEXT,
  benefits TEXT,
  funding_information TEXT,
  application_deadline TIMESTAMPTZ NOT NULL,
  application_url TEXT NOT NULL CHECK (application_url ~* '^https?://'),
  source_url TEXT NOT NULL CHECK (source_url ~* '^https?://'),
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (
    verification_status IN ('verified', 'needs_review', 'unverified')
  ),
  verification_notes TEXT,
  last_checked_at TIMESTAMPTZ,
  verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'published', 'expired', 'archived', 'unpublished')
  ),
  is_demo BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  archived_at TIMESTAMPTZ,
  CONSTRAINT demo_cannot_be_verified CHECK (NOT (is_demo = true AND verification_status = 'verified'))
);

-- 4. Opportunity Verification Logs (immutable verification audit trail)
CREATE TABLE IF NOT EXISTS public.opportunity_verification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  editor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  previous_status TEXT NOT NULL CHECK (previous_status IN ('verified', 'needs_review', 'unverified')),
  new_status TEXT NOT NULL CHECK (new_status IN ('verified', 'needs_review', 'unverified')),
  source_checked TEXT NOT NULL CHECK (source_checked ~* '^https?://'),
  notes TEXT,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Audit Logs (administrative actions trail)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Performance & query indexes
CREATE INDEX IF NOT EXISTS idx_opportunities_public_active
  ON public.opportunities (status, application_deadline)
  WHERE status = 'published' AND archived_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_opportunities_category
  ON public.opportunities (category_id);

CREATE INDEX IF NOT EXISTS idx_opportunities_verification
  ON public.opportunities (verification_status);

CREATE INDEX IF NOT EXISTS idx_opportunities_published_at
  ON public.opportunities (published_at DESC);

CREATE INDEX IF NOT EXISTS idx_verification_logs_opportunity
  ON public.opportunity_verification_logs (opportunity_id, checked_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
  ON public.audit_logs (created_at DESC);

-- Seed the 10 official platform categories (taxonomy configuration)
INSERT INTO public.categories (name, slug, description, icon, display_order, is_active)
VALUES
  ('Internships', 'internships', 'Structured workplace placements and early-career internships.', 'briefcase', 1, true),
  ('Scholarships', 'scholarships', 'Academic scholarships, fellowships, and tuition awards.', 'graduation-cap', 2, true),
  ('Education and Training', 'education-and-training', 'Formal courses, bootcamps, and accredited learning programmes.', 'book-open', 3, true),
  ('Skills Development', 'skills-development', 'Technical, digital, vocational, and leadership skill tracks.', 'wrench', 4, true),
  ('Funding and Grants', 'funding-and-grants', 'Non-repayable grants, seed stipends, and project funding.', 'coins', 5, true),
  ('Entrepreneurship', 'entrepreneurship', 'Incubators, accelerators, and youth venture support.', 'rocket', 6, true),
  ('Employment', 'employment', 'Entry-level jobs, graduate trainee roles, and apprenticeships.', 'users', 7, true),
  ('Community Programmes', 'community-programmes', 'Civic fellowships, volunteering, and local impact initiatives.', 'heart-handshake', 8, true),
  ('Workshops and Events', 'workshops-and-events', 'Conferences, career fairs, hackathons, and short workshops.', 'calendar', 9, true),
  ('Other Opportunities', 'other-opportunities', 'Additional credible development opportunities for young people.', 'grid', 10, true)
ON CONFLICT (slug) DO NOTHING;
