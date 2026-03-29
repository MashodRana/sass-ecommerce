'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/api';
import { clearAccessToken, setAccessToken } from '@/lib/auth';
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
  };
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('superadmin@platform.com');
  const [password, setPassword] = useState('Admin@123');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await apiRequest<LoginResponse>('/auth/login', {
        method: 'POST',
        body: { email, password },
      });

      if (result.user.role !== 'SUPER_ADMIN') {
        clearAccessToken();
        setError('This account is not allowed in Super Admin panel.');
        return;
      }

      setAccessToken(result.access_token);
      router.replace('/plans');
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
          <CardTitle className="text-2xl">Super Admin Login</CardTitle>
          <CardDescription>Use seeded credentials to continue.</CardDescription>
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

          <Button
            disabled={loading}
            className="w-full"
            type="submit"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>
        </CardContent>
      </Card>
    </main>
  );
}
