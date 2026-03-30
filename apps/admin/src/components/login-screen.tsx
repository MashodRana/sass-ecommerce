'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/api';
import { clearAuthSession, setAuthSession } from '@/lib/auth';
import { getBrowserHostContext } from '@/lib/host-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

type LoginResponse = {
  access_token: string;
  user: {
    id: string;
    email: string;
    role: string;
    tenantId: string | null;
    authVersion: number;
    setupCompleted: boolean | null;
  };
};

export function LoginScreen() {
  const router = useRouter();
  const [hostContext, setHostContext] = useState<ReturnType<typeof getBrowserHostContext> | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const context = getBrowserHostContext();
    setHostContext(context);

    if (context.type === 'tenant') {
      setEmail(`${context.subdomain}-admin@platform.com`);
      setPassword('Tenant@123');
      return;
    }

    setEmail('superadmin@platform.com');
    setPassword('Admin@123');
  }, []);

  if (!hostContext) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-6">
        <Card className="w-full">
          <CardHeader>
            <CardTitle className="text-2xl">Loading login...</CardTitle>
            <CardDescription>Preparing the correct admin context.</CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  const isTenantHost = hostContext.type === 'tenant';

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await apiRequest<LoginResponse>('/auth/login', {
        method: 'POST',
        body: { email, password },
      });

      if (isTenantHost) {
        if (result.user.role !== 'TENANT_ADMIN' || !result.user.tenantId) {
          clearAuthSession();
          setError('This account is not allowed in tenant admin.');
          return;
        }
      } else if (result.user.role !== 'SUPER_ADMIN') {
        clearAuthSession();
        setError('This account is not allowed in Super Admin panel.');
        return;
      }

      setAuthSession({
        accessToken: result.access_token,
        user: result.user,
      });

      router.replace(isTenantHost ? '/admin' : '/plans');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-6">
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-2xl">
            {isTenantHost ? 'Tenant Admin Login' : 'Super Admin Login'}
          </CardTitle>
          <CardDescription>
            {isTenantHost
              ? `Sign in to manage ${hostContext.subdomain}.`
              : 'Use seeded credentials to continue.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label className="mb-1 block">Email</Label>
              <Input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                type="email"
                required
              />
            </div>

            <div>
              <Label className="mb-1 block">Password</Label>
              <Input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                required
              />
            </div>

            {error ? <p className="text-sm text-red-600">{error}</p> : null}

            <Button disabled={loading} className="w-full" type="submit">
              {loading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
