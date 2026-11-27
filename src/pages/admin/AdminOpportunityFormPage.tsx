import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { Category, Opportunity, OpportunityFormInput } from '../../types/domain';
import { AdminLayout } from '../../layouts/AdminLayout';
import { useAuth } from '../../contexts/AuthContext';
import {
  createOpportunity,
  fetchCategories,
  fetchOpportunityByIdAdmin,
  updateOpportunity,
} from '../../services/opportunities/opportunityService';
import { OpportunityForm } from '../../components/forms/OpportunityForm';

export function AdminOpportunityFormPage() {
  const { id } = useParams<{ id?: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [categories, setCategories] = useState<Category[]>([]);
  const [existing, setExisting] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [cats, opp] = await Promise.all([
          fetchCategories(),
          id ? fetchOpportunityByIdAdmin(id) : Promise.resolve(null),
        ]);
        if (!active) return;
        setCategories(cats);
        setExisting(opp);
        if (id && !opp) {
          setError('Opportunity record not found.');
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load form data.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleSubmit(input: OpportunityFormInput) {
    if (!user) return;
    setSubmitting(true);
    setError(null);
    try {
      if (isEditing && existing) {
        await updateOpportunity(existing.id, input, user.id, existing);
      } else {
        await createOpportunity(input, user.id);
      }
      navigate('/admin/opportunities');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save opportunity.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AdminLayout
      title={isEditing ? 'Edit Opportunity' : 'Create Opportunity'}
      breadcrumb={`Editor Desk / Opportunities / ${isEditing ? 'Edit' : 'New'}`}
    >
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          Loading opportunity editor...
        </div>
      ) : (
        <OpportunityForm
          categories={categories}
          initialData={existing}
          submitting={submitting}
          serverError={error}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/admin/opportunities')}
        />
      )}
    </AdminLayout>
  );
}
