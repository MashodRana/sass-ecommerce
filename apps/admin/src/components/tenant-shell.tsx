'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RequireAuth } from '@/components/require-auth';
import { apiRequest } from '@/lib/api';
import { clearAuthSession, getAuthSession } from '@/lib/auth';
import { getBrowserHostContext } from '@/lib/host-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function TenantShell() {
  const router = useRouter();
  const [session, setSession] = useState<ReturnType<typeof getAuthSession>>(null);
  const [hostContext, setHostContext] = useState<ReturnType<typeof getBrowserHostContext> | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    setSession(getAuthSession());
    setHostContext(getBrowserHostContext());
  }, []);

  const isSetupCompleted = Boolean(session?.user.setupCompleted);

  async function logout() {
    setIsLoggingOut(true);
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
        withAuth: true,
      });
    } catch {
      // Ignore logout errors and clear the local session anyway.
    } finally {
      clearAuthSession();
      router.replace('/admin/login');
      setIsLoggingOut(false);
    }
  }

  return (
    <RequireAuth expectedRole="TENANT_ADMIN" loginPath="/admin/login">
      <main className="mx-auto max-w-5xl p-6">
        <div className="mb-8 flex items-center justify-between border-b border-gray-200 pb-4">
          <div>
            <p className="text-sm text-gray-500">Tenant Admin</p>
            <h1 className="text-2xl font-semibold text-gray-900">
              {hostContext?.type === 'tenant' ? `${hostContext.subdomain} admin` : 'Tenant admin'}
            </h1>
            <p className="text-sm text-gray-600">{session?.user.email}</p>
          </div>
          <Button onClick={logout} variant="outline" size="sm" disabled={isLoggingOut}>
            {isLoggingOut ? 'Logging out...' : 'Logout'}
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>
              {isSetupCompleted ? 'Dashboard Shell' : 'Setup Required Before Dashboard'}
            </CardTitle>
            <CardDescription>
              {isSetupCompleted
                ? 'Tenant login is working and this shell is ready for Part 3 dashboard modules.'
                : 'This tenant can log in, but the setup wizard still blocks the real dashboard until Part 3.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-gray-700">
            <p>Authenticated tenant admin session is active.</p>
            <p>Store setup completed: {isSetupCompleted ? 'Yes' : 'No'}</p>
            {!isSetupCompleted ? (
              <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-800">
                Placeholder gate: only the admin shell is available in Part 2. Setup completion
                will unlock the real dashboard in Part 3.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </main>
    </RequireAuth>
  );
}
