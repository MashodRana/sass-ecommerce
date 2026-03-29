'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { RequireAuth } from '@/components/require-auth';
import { SuperNav } from '@/components/super-nav';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

type Tenant = {
  id: string;
  name: string;
  subdomain: string;
  status: 'active' | 'suspended';
  createdAt: string;
  subscriptions: Array<{
    id: string;
    plan_id: string | null;
    status: 'pending' | 'active' | 'expired';
    expires_at: string | null;
  }>;
};

export default function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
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

  useEffect(() => {
    loadTenants();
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

  return (
    <RequireAuth>
      <main className="mx-auto max-w-6xl p-6">
        <SuperNav />

        <Card>
          <CardHeader>
            <CardTitle>Tenants</CardTitle>
            <CardDescription>Suspend or activate tenant access.</CardDescription>
          </CardHeader>
          <CardContent>
            {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
            {message ? <p className="mb-4 text-sm text-green-600">{message}</p> : null}

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Store</TableHead>
                  <TableHead>Subdomain</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Active Subscriptions</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5}>
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading tenants...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : tenants.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5}>No tenants found.</TableCell>
                  </TableRow>
                ) : (
                  tenants.map((tenant) => (
                    <TableRow key={tenant.id}>
                      <TableCell>{tenant.name}</TableCell>
                      <TableCell>{tenant.subdomain}</TableCell>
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
