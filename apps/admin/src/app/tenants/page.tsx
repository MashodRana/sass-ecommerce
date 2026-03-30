'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { RequireAuth } from '@/components/require-auth';
import { SuperNav } from '@/components/super-nav';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Tenant = {
  id: string;
  name: string;
  subdomain: string;
  status: 'active' | 'suspended';
  setup_completed: boolean;
  createdAt: string;
  users?: Array<{
    id: string;
    email: string;
  }>;
  subscriptions: Array<{
    id: string;
    plan_id: string | null;
    status: 'pending' | 'active' | 'expired';
    expires_at: string | null;
  }>;
};

type Plan = {
  id: string;
  name: string;
};

export default function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    subdomain: '',
    plan_id: '',
    admin_email: '',
    admin_password: '',
  });
  const [confirmAction, setConfirmAction] = useState<{
    tenant: Tenant;
    action: 'suspend' | 'activate';
  } | null>(null);

  async function loadTenants() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<Tenant[]>('/super/tenants', { withAuth: true });
      setTenants(data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load tenants');
    } finally {
      setLoading(false);
    }
  }

  async function loadPlans() {
    try {
      const data = await apiRequest<Plan[]>('/plans');
      setPlans(data);
      setForm((current) => ({
        ...current,
        plan_id: current.plan_id || data[0]?.id || '',
      }));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load plans');
    }
  }

  useEffect(() => {
    loadTenants();
    loadPlans();
  }, []);

  async function updateStatus(id: string, action: 'suspend' | 'activate') {
    setError(null);
    setMessage(null);
    setIsUpdating(true);
    try {
      await apiRequest(`/super/tenants/${id}/${action}`, {
        method: 'PATCH',
        withAuth: true,
      });
      setMessage(`Tenant ${action}ed.`);
      setConfirmAction(null);
      await loadTenants();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Could not update tenant status');
    } finally {
      setIsUpdating(false);
    }
  }

  async function createTenant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setIsCreating(true);
    try {
      await apiRequest('/super/tenants', {
        method: 'POST',
        withAuth: true,
        body: form,
      });
      setMessage(`Tenant ${form.subdomain} created successfully.`);
      setCreateOpen(false);
      setForm({
        name: '',
        subdomain: '',
        plan_id: plans[0]?.id || '',
        admin_email: '',
        admin_password: '',
      });
      await loadTenants();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Could not create tenant');
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <RequireAuth expectedRole="SUPER_ADMIN" loginPath="/login">
      <main className="mx-auto max-w-6xl p-6">
        <SuperNav />

        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <CardTitle>Tenants</CardTitle>
                <CardDescription>Create pilot stores and manage tenant access.</CardDescription>
              </div>
              <Button onClick={() => setCreateOpen(true)}>Create tenant</Button>
            </div>
          </CardHeader>
          <CardContent>
            {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
            {message ? <p className="mb-4 text-sm text-green-600">{message}</p> : null}

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Store</TableHead>
                  <TableHead>Subdomain</TableHead>
                  <TableHead>Admin</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Setup</TableHead>
                  <TableHead>Active Subscriptions</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7}>
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading tenants...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : tenants.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7}>No tenants found.</TableCell>
                  </TableRow>
                ) : (
                  tenants.map((tenant) => (
                    <TableRow key={tenant.id}>
                      <TableCell>{tenant.name}</TableCell>
                      <TableCell>{tenant.subdomain}</TableCell>
                      <TableCell>{tenant.users?.[0]?.email ?? '-'}</TableCell>
                      <TableCell>
                        <Badge
                          className={
                            tenant.status === 'active'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-slate-50 text-slate-700'
                          }
                          variant="outline"
                        >
                          {tenant.status.charAt(0).toUpperCase() + tenant.status.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            tenant.setup_completed
                              ? 'border-blue-200 bg-blue-50 text-blue-700'
                              : 'border-amber-200 bg-amber-50 text-amber-700'
                          }
                        >
                          {tenant.setup_completed ? 'Completed' : 'Pending'}
                        </Badge>
                      </TableCell>
                      <TableCell>{tenant.subscriptions.length}</TableCell>
                      <TableCell>
                        {tenant.status === 'active' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setConfirmAction({ tenant, action: 'suspend' })}
                            disabled={isUpdating}
                          >
                            Suspend
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => setConfirmAction({ tenant, action: 'activate' })}
                            disabled={isUpdating}
                          >
                            Activate
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Dialog open={createOpen} onOpenChange={(open) => !isCreating && setCreateOpen(open)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create tenant</DialogTitle>
              <DialogDescription>
                Provision a store manually for a pilot customer and create its tenant admin.
              </DialogDescription>
            </DialogHeader>
            <form className="space-y-4" onSubmit={createTenant}>
              <div>
                <Label className="mb-1 block">Store name</Label>
                <Input
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  required
                />
              </div>
              <div>
                <Label className="mb-1 block">Subdomain</Label>
                <Input
                  value={form.subdomain}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      subdomain: event.target.value.toLowerCase().replace(/\s+/g, '-'),
                    })
                  }
                  required
                />
              </div>
              <div>
                <Label className="mb-1 block">Plan</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
                  value={form.plan_id}
                  onChange={(event) => setForm({ ...form, plan_id: event.target.value })}
                  required
                >
                  {plans.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label className="mb-1 block">Admin email</Label>
                <Input
                  value={form.admin_email}
                  onChange={(event) => setForm({ ...form, admin_email: event.target.value })}
                  type="email"
                  required
                />
              </div>
              <div>
                <Label className="mb-1 block">Admin password</Label>
                <Input
                  value={form.admin_password}
                  onChange={(event) => setForm({ ...form, admin_password: event.target.value })}
                  type="password"
                  minLength={8}
                  required
                />
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  disabled={isCreating}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isCreating || plans.length === 0}>
                  {isCreating ? 'Creating...' : 'Create Tenant'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog
          open={Boolean(confirmAction)}
          onOpenChange={(open) => {
            if (isUpdating) {
              return;
            }
            if (!open) {
              setConfirmAction(null);
            }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {confirmAction?.action === 'suspend' ? 'Confirm suspension' : 'Confirm activation'}
              </DialogTitle>
              <DialogDescription>
                {confirmAction
                  ? `Are you sure you want to ${confirmAction.action} ${confirmAction.tenant.name}?`
                  : 'Please confirm this action.'}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmAction(null)} disabled={isUpdating}>
                Cancel
              </Button>
              <Button
                variant={confirmAction?.action === 'suspend' ? 'destructive' : 'default'}
                onClick={() =>
                  confirmAction
                    ? updateStatus(confirmAction.tenant.id, confirmAction.action)
                    : undefined
                }
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {confirmAction?.action === 'suspend' ? 'Suspending...' : 'Activating...'}
                  </>
                ) : confirmAction?.action === 'suspend' ? (
                  'Confirm Suspend'
                ) : (
                  'Confirm Activate'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </RequireAuth>
  );
}
