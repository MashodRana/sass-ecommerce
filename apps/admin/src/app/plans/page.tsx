'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { RequireAuth } from '@/components/require-auth';
import { SuperNav } from '@/components/super-nav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

type Plan = {
  id: string;
  name: string;
  price_monthly: number;
  price_yearly: number;
  product_limit: number;
  is_active: boolean;
  deleted_at: string | null;
  status: 'active' | 'inactive' | 'deleted';
};

type DeletePlanResponse = {
  mode: 'soft_delete' | 'hard_delete';
  message: string;
  plan?: Plan;
  id?: string;
};

const defaultForm = {
  name: '',
  price_monthly: 0,
  price_yearly: 0,
  product_limit: 1,
  is_active: true,
};

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(defaultForm);
  const [deleteTarget, setDeleteTarget] = useState<Plan | null>(null);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [confirmSaveModalOpen, setConfirmSaveModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isEditing = useMemo(() => Boolean(editingId), [editingId]);

  async function loadPlans() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<Plan[]>('/super/plans?includeDeleted=true', { withAuth: true });
      setPlans(data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load plans');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPlans();
  }, []);

  function openCreateModal() {
    setEditingId(null);
    setForm(defaultForm);
    setFormModalOpen(true);
  }

  function startEdit(plan: Plan) {
    setEditingId(plan.id);
    setForm({
      name: plan.name,
      price_monthly: plan.price_monthly,
      price_yearly: plan.price_yearly,
      product_limit: plan.product_limit,
      is_active: plan.is_active,
    });
    setFormModalOpen(true);
  }

  function onFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setConfirmSaveModalOpen(true);
  }

  async function savePlan() {
    setError(null);
    setMessage(null);
    setIsSaving(true);

    try {
      if (editingId) {
        const updated = await apiRequest<Plan>(`/super/plans/${editingId}`, {
          method: 'PATCH',
          withAuth: true,
          body: {
            ...form,
            status: form.is_active ? 'active' : 'inactive',
          },
        });

        setPlans((prev) => prev.map((plan) => (plan.id === updated.id ? updated : plan)));
        setMessage('Plan updated.');
      } else {
        const created = await apiRequest<Plan>('/super/plans', {
          method: 'POST',
          withAuth: true,
          body: {
            ...form,
            status: form.is_active ? 'active' : 'inactive',
          },
        });

        setPlans((prev) => [created, ...prev]);
        setMessage('Plan created.');
      }

      setForm(defaultForm);
      setEditingId(null);
      setConfirmSaveModalOpen(false);
      setFormModalOpen(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save plan');
    } finally {
      setIsSaving(false);
    }
  }

  async function removePlan() {
    if (!deleteTarget) {
      return;
    }

    setError(null);
    setMessage(null);
    setIsDeleting(true);

    try {
      const result = await apiRequest<DeletePlanResponse>(`/super/plans/${deleteTarget.id}`, {
        method: 'DELETE',
        withAuth: true,
      });

      if (result.mode === 'soft_delete' && result.plan) {
        setPlans((prev) => prev.map((plan) => (plan.id === result.plan?.id ? result.plan : plan)));
      } else {
        setPlans((prev) => prev.filter((plan) => plan.id !== deleteTarget.id));
      }

      setMessage(`${result.message} (${result.mode})`);
      setDeleteTarget(null);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Could not delete plan');
    } finally {
      setIsDeleting(false);
    }
  }

  function closeFormModal() {
    if (isSaving) {
      return;
    }
    setFormModalOpen(false);
    setConfirmSaveModalOpen(false);
  }

  return (
    <RequireAuth expectedRole="SUPER_ADMIN" loginPath="/login">
      <main className="mx-auto max-w-6xl p-6">
        <SuperNav />

        <Card className="mb-8">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Plans</CardTitle>
              <CardDescription>Create, edit, and delete subscription plans.</CardDescription>
            </div>
            <Button onClick={openCreateModal}>Create Plan</Button>
          </CardHeader>
          <CardContent>
            {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
            {message ? <p className="mb-4 text-sm text-green-600">{message}</p> : null}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Monthly</TableHead>
                  <TableHead>Yearly</TableHead>
                  <TableHead>Product Limit</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading plans...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : plans.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6}>No plans found.</TableCell>
                  </TableRow>
                ) : (
                  plans.map((plan) => (
                    <TableRow key={plan.id}>
                      <TableCell>{plan.name}</TableCell>
                      <TableCell>BDT {plan.price_monthly}</TableCell>
                      <TableCell>BDT {plan.price_yearly}</TableCell>
                      <TableCell>{plan.product_limit}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Badge
                            className={
                              plan.status === 'active'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : plan.status === 'inactive'
                                  ? 'border-amber-200 bg-amber-50 text-amber-700'
                                  : 'border-rose-200 bg-rose-50 text-rose-700'
                            }
                            variant="outline"
                          >
                            {plan.status.charAt(0).toUpperCase() + plan.status.slice(1)}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => startEdit(plan)}
                            disabled={isSaving || isDeleting}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setDeleteTarget(plan)}
                            disabled={isSaving || isDeleting}
                          >
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Dialog
          open={formModalOpen}
          onOpenChange={(open) => {
            if (!open) {
              closeFormModal();
              return;
            }
            setFormModalOpen(true);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{isEditing ? 'Update plan' : 'Create plan'}</DialogTitle>
              <DialogDescription>Fill in plan details then continue to confirmation.</DialogDescription>
            </DialogHeader>
            <form onSubmit={onFormSubmit} className="grid gap-3">
              <div className="space-y-1">
                <Label>Plan Name</Label>
                <Input
                  placeholder="Plan name"
                  value={form.name}
                  onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Monthly (BDT)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.price_monthly}
                  onChange={(event) => setForm((prev) => ({ ...prev, price_monthly: Number(event.target.value) || 0 }))}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Yearly (BDT)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.price_yearly}
                  onChange={(event) => setForm((prev) => ({ ...prev, price_yearly: Number(event.target.value) || 0 }))}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Product Limit</Label>
                <Input
                  type="number"
                  min={1}
                  value={form.product_limit}
                  onChange={(event) => setForm((prev) => ({ ...prev, product_limit: Number(event.target.value) || 1 }))}
                  required
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(event) => setForm((prev) => ({ ...prev, is_active: event.target.checked }))}
                />
                Active
              </label>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeFormModal} disabled={isSaving}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  Continue
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog
          open={confirmSaveModalOpen}
          onOpenChange={(open) => {
            if (isSaving) {
              return;
            }
            setConfirmSaveModalOpen(open);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{isEditing ? 'Confirm update' : 'Confirm creation'}</DialogTitle>
              <DialogDescription>
                {isEditing
                  ? 'Are you sure you want to update this plan with the current values?'
                  : 'Are you sure you want to create this plan with the current values?'}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmSaveModalOpen(false)} disabled={isSaving}>
                Back
              </Button>
              <Button onClick={savePlan} disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : isEditing ? (
                  'Confirm Update'
                ) : (
                  'Confirm Create'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (isDeleting) {
              return;
            }
            if (!open) {
              setDeleteTarget(null);
            }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete plan</DialogTitle>
              <DialogDescription>
                {deleteTarget
                  ? `Delete ${deleteTarget.name}? It may soft delete or hard delete depending on active subscriptions.`
                  : 'Delete this plan?'}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={isDeleting}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={removePlan} disabled={isDeleting}>
                {isDeleting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Confirm Delete'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </RequireAuth>
  );
}
