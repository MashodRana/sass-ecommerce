'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';
import { getAuthSession } from '@/lib/auth';
import { getBrowserHostContext } from '@/lib/host-context';

export function RequireAuth({
  children,
  expectedRole,
  loginPath,
}: {
  children: React.ReactNode;
  expectedRole: 'SUPER_ADMIN' | 'TENANT_ADMIN';
  loginPath: string;
}) {
  const router = useRouter();
  const isHydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const session = isHydrated ? getAuthSession() : null;
  const hostContext = isHydrated ? getBrowserHostContext() : null;
  const hasAccess =
    Boolean(session?.accessToken) &&
    session?.user.role === expectedRole &&
    (expectedRole !== 'TENANT_ADMIN' || hostContext?.type === 'tenant');

  useEffect(() => {
    if (isHydrated && !hasAccess) {
      router.replace(loginPath);
    }
  }, [hasAccess, isHydrated, loginPath, router]);

  if (!isHydrated || !hasAccess) {
    return <div className="p-6 text-sm text-gray-600">Checking auth...</div>;
  }

  return <>{children}</>;
}
