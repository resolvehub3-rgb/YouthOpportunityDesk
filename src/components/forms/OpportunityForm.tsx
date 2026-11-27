import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type {
  Category,
  DeliveryMode,
  Opportunity,
  OpportunityFormInput,
  OpportunityStatus,
  OpportunityType,
  VerificationStatus,
} from '../../types/domain';
import {
  DELIVERY_MODE_LABELS,
  OPPORTUNITY_TYPE_LABELS,
  validateOpportunityForm,
} from '../../utils/opportunityRules';

interface OpportunityFormProps {
  categories: Category[];
  initialData?: Opportunity | null;
  submitting: boolean;
  serverError: string | null;
  onSubmit: (data: OpportunityFormInput) => Promise<void>;
  onCancel: () => void;
}

function toDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toDateInput(iso: string | null | undefined): string {
  if (!iso) return new Date().toISOString().slice(0, 10);
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return new Date().toISOString().slice(0, 10);
  return date.toISOString().slice(0, 10);
}

export function OpportunityForm({
  categories,
  initialData,
  submitting,
  serverError,
  onSubmit,
  onCancel,
}: OpportunityFormProps) {
  const [form, setForm] = useState<OpportunityFormInput>({
    title: initialData?.title ?? '',
    organization_name: initialData?.organization_name ?? '',
    category_id: initialData?.category_id ?? categories[0]?.id ?? '',
    opportunity_type: initialData?.opportunity_type ?? 'internship',
    summary: initialData?.summary ?? '',
    description: initialData?.description ?? '',
    location: initialData?.location ?? '',
    delivery_mode: initialData?.delivery_mode ?? 'online',
    eligibility: initialData?.eligibility ?? '',
    age_requirements: initialData?.age_requirements ?? '',
    education_requirements: initialData?.education_requirements ?? '',
    qualifications: initialData?.qualifications ?? '',
    benefits: initialData?.benefits ?? '',
    funding_information: initialData?.funding_information ?? '',
    application_deadline: toDatetimeLocal(initialData?.application_deadline),
    application_url: initialData?.application_url ?? '',
    source_url: initialData?.source_url ?? '',
    verification_status: initialData?.verification_status ?? 'unverified',
    verification_notes: initialData?.verification_notes ?? '',
    last_checked_at: toDateInput(initialData?.last_checked_at),
    status: initialData?.status ?? 'draft',
    is_demo: initialData?.is_demo ?? false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  function updateField<K extends keyof OpportunityFormInput>(
    key: K,
    value: OpportunityFormInput[K]
  ) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'is_demo' && value === true && next.verification_status === 'verified') {
        next.verification_status = 'unverified';
      }
      return next;
    });
    if (errors[key]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  }

  async function submitWithStatus(targetStatus: OpportunityStatus) {
    const nextForm: OpportunityFormInput = {
      ...form,
      category_id: form.category_id || categories[0]?.id || '',
      status: targetStatus,
    };
    const validationErrors = validateOpportunityForm(nextForm);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    await onSubmit(nextForm);
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitWithStatus(form.status);
  }

  const inputClass = (field: string) =>
    `w-full rounded-lg border px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none ${
      errors[field]
        ? 'border-red-400 focus:border-red-600'
        : 'border-slate-200 focus:border-emerald-600'
    }`;

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6" noValidate>
      {serverError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      {/* Basic Details */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-navy-900">
          Basic Opportunity Information
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="opp-title" className="block text-xs font-semibold text-slate-700 mb-1">
              Opportunity Title *
            </label>
            <input
              id="opp-title"
              type="text"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              className={inputClass('title')}
              placeholder="e.g., Digital Skills & Cloud Engineering Fellowship"
            />
            {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="opp-org" className="block text-xs font-semibold text-slate-700 mb-1">
              Organization Name *
            </label>
            <input
              id="opp-org"
              type="text"
              value={form.organization_name}
              onChange={(e) => updateField('organization_name', e.target.value)}
              className={inputClass('organization_name')}
              placeholder="Official issuing organization"
            />
            {errors.organization_name && (
              <p className="mt-1 text-xs text-red-600">{errors.organization_name}</p>
            )}
          </div>

          <div>
            <label htmlFor="opp-category" className="block text-xs font-semibold text-slate-700 mb-1">
              Category *
            </label>
            <select
              id="opp-category"
              value={form.category_id}
              onChange={(e) => updateField('category_id', e.target.value)}
              className={inputClass('category_id')}
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            {errors.category_id && (
              <p className="mt-1 text-xs text-red-600">{errors.category_id}</p>
            )}
          </div>

          <div>
            <label htmlFor="opp-type" className="block text-xs font-semibold text-slate-700 mb-1">
              Opportunity Type *
            </label>
            <select
              id="opp-type"
              value={form.opportunity_type}
              onChange={(e) =>
                updateField('opportunity_type', e.target.value as OpportunityType)
              }
              className={inputClass('opportunity_type')}
            >
              {Object.entries(OPPORTUNITY_TYPE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="opp-mode" className="block text-xs font-semibold text-slate-700 mb-1">
              Delivery Mode *
            </label>
            <select
              id="opp-mode"
              value={form.delivery_mode}
              onChange={(e) =>
                updateField('delivery_mode', e.target.value as DeliveryMode)
              }
              className={inputClass('delivery_mode')}
            >
              {Object.entries(DELIVERY_MODE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="opp-location" className="block text-xs font-semibold text-slate-700 mb-1">
              Location *
            </label>
            <input
              id="opp-location"
              type="text"
              value={form.location}
              onChange={(e) => updateField('location', e.target.value)}
              className={inputClass('location')}
              placeholder="e.g., Accra, Ghana or Global (Remote)"
            />
            {errors.location && (
              <p className="mt-1 text-xs text-red-600">{errors.location}</p>
            )}
          </div>

          <div>
            <label htmlFor="opp-deadline" className="block text-xs font-semibold text-slate-700 mb-1">
              Application Deadline (Local Time) *
            </label>
            <input
              id="opp-deadline"
              type="datetime-local"
              value={form.application_deadline}
              onChange={(e) => updateField('application_deadline', e.target.value)}
              className={inputClass('application_deadline')}
            />
            {errors.application_deadline && (
              <p className="mt-1 text-xs text-red-600">{errors.application_deadline}</p>
            )}
          </div>

          <div className="md:col-span-2">
            <label htmlFor="opp-summary" className="block text-xs font-semibold text-slate-700 mb-1">
              Short Summary *
            </label>
            <input
              id="opp-summary"
              type="text"
              value={form.summary}
              onChange={(e) => updateField('summary', e.target.value)}
              className={inputClass('summary')}
              placeholder="1–2 sentence overview shown on discovery cards"
            />
            {errors.summary && (
              <p className="mt-1 text-xs text-red-600">{errors.summary}</p>
            )}
          </div>

          <div className="md:col-span-2">
            <label htmlFor="opp-description" className="block text-xs font-semibold text-slate-700 mb-1">
              Full Description *
            </label>
            <textarea
              id="opp-description"
              rows={5}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              className={inputClass('description')}
              placeholder="Complete description of the programme, structure, and application steps..."
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-600">{errors.description}</p>
            )}
          </div>
        </div>
      </section>

      {/* Eligibility & Benefits */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-navy-900">
          Eligibility, Qualifications &amp; Benefits
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="opp-eligibility" className="block text-xs font-semibold text-slate-700 mb-1">
              Eligibility Requirements *
            </label>
            <textarea
              id="opp-eligibility"
              rows={3}
              value={form.eligibility}
              onChange={(e) => updateField('eligibility', e.target.value)}
              className={inputClass('eligibility')}
              placeholder="State residency, citizenship, student/graduate status, and key criteria..."
            />
            {errors.eligibility && (
              <p className="mt-1 text-xs text-red-600">{errors.eligibility}</p>
            )}
          </div>

          <div>
            <label htmlFor="opp-age" className="block text-xs font-semibold text-slate-700 mb-1">
              Age Requirements
            </label>
            <input
              id="opp-age"
              type="text"
              value={form.age_requirements}
              onChange={(e) => updateField('age_requirements', e.target.value)}
              className={inputClass('age_requirements')}
              placeholder="e.g., 18–29 years"
            />
          </div>

          <div>
            <label htmlFor="opp-edu" className="block text-xs font-semibold text-slate-700 mb-1">
              Educational Requirements
            </label>
            <input
              id="opp-edu"
              type="text"
              value={form.education_requirements}
              onChange={(e) => updateField('education_requirements', e.target.value)}
              className={inputClass('education_requirements')}
              placeholder="e.g., Final-year undergraduate or recent graduate"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="opp-qual" className="block text-xs font-semibold text-slate-700 mb-1">
              Required Qualifications
            </label>
            <textarea
              id="opp-qual"
              rows={2}
              value={form.qualifications}
              onChange={(e) => updateField('qualifications', e.target.value)}
              className={inputClass('qualifications')}
              placeholder="Skills, portfolio, transcripts, or reference requirements stated by provider"
            />
          </div>

          <div>
            <label htmlFor="opp-benefits" className="block text-xs font-semibold text-slate-700 mb-1">
              Benefits
            </label>
            <textarea
              id="opp-benefits"
              rows={2}
              value={form.benefits}
              onChange={(e) => updateField('benefits', e.target.value)}
              className={inputClass('benefits')}
              placeholder="Mentorship, certificate, placement, networking..."
            />
          </div>

          <div>
            <label htmlFor="opp-funding" className="block text-xs font-semibold text-slate-700 mb-1">
              Funding Information
            </label>
            <textarea
              id="opp-funding"
              rows={2}
              value={form.funding_information}
              onChange={(e) => updateField('funding_information', e.target.value)}
              className={inputClass('funding_information')}
              placeholder="Tuition coverage, monthly stipend, or unpaid..."
            />
          </div>
        </div>
      </section>

      {/* Official URLs & Verification */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-navy-900">
          Official Links &amp; Verification Record
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="opp-apply-url" className="block text-xs font-semibold text-slate-700 mb-1">
              Official Application URL *
            </label>
            <input
              id="opp-apply-url"
              type="url"
              value={form.application_url}
              onChange={(e) => updateField('application_url', e.target.value)}
              className={inputClass('application_url')}
              placeholder="https://official-provider.org/apply"
            />
            {errors.application_url && (
              <p className="mt-1 text-xs text-red-600">{errors.application_url}</p>
            )}
          </div>

          <div>
            <label htmlFor="opp-source-url" className="block text-xs font-semibold text-slate-700 mb-1">
              Official Source URL *
            </label>
            <input
              id="opp-source-url"
              type="url"
              value={form.source_url}
              onChange={(e) => updateField('source_url', e.target.value)}
              className={inputClass('source_url')}
              placeholder="https://official-provider.org/announcement"
            />
            {errors.source_url && (
              <p className="mt-1 text-xs text-red-600">{errors.source_url}</p>
            )}
          </div>

          <div>
            <label htmlFor="opp-verif-status" className="block text-xs font-semibold text-slate-700 mb-1">
              Verification Status
            </label>
            <select
              id="opp-verif-status"
              value={form.verification_status}
              disabled={form.is_demo}
              onChange={(e) =>
                updateField('verification_status', e.target.value as VerificationStatus)
              }
              className={inputClass('verification_status')}
            >
              <option value="unverified">Unverified</option>
              <option value="needs_review">Needs Review</option>
              <option value="verified">Verified</option>
            </select>
            {errors.verification_status && (
              <p className="mt-1 text-xs text-red-600">{errors.verification_status}</p>
            )}
          </div>

          <div>
            <label htmlFor="opp-last-checked" className="block text-xs font-semibold text-slate-700 mb-1">
              Last Checked Date
            </label>
            <input
              id="opp-last-checked"
              type="date"
              value={form.last_checked_at}
              onChange={(e) => updateField('last_checked_at', e.target.value)}
              className={inputClass('last_checked_at')}
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="opp-verif-notes" className="block text-xs font-semibold text-slate-700 mb-1">
              Verification Notes {form.verification_status === 'verified' ? '*' : ''}
            </label>
            <textarea
              id="opp-verif-notes"
              rows={2}
              value={form.verification_notes}
              onChange={(e) => updateField('verification_notes', e.target.value)}
              className={inputClass('verification_notes')}
              placeholder="Record how the official source and deadline were confirmed..."
            />
            {errors.verification_notes && (
              <p className="mt-1 text-xs text-red-600">{errors.verification_notes}</p>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="inline-flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_demo}
                onChange={(e) => updateField('is_demo', e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span>
                Mark as demonstration record (<strong className="text-amber-800">DEMO DATA — NOT A REAL OPPORTUNITY</strong>). Demonstration records cannot be marked Verified.
              </span>
            </label>
          </div>
        </div>
      </section>

      {/* Form Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitWithStatus('draft')}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-50"
          >
            {submitting ? 'Saving...' : 'Save as Draft'}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitWithStatus('published')}
            className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {submitting ? 'Publishing...' : 'Publish Opportunity'}
          </button>
        </div>
      </div>
    </form>
  );
}
