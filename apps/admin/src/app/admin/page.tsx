import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { resolveHostContext } from '@/lib/host-context';
import { TenantShell } from '@/components/tenant-shell';

export default async function TenantAdminPage() {
  const host = (await headers()).get('host');
  const hostname = host?.split(':')[0] ?? null;
  const hostContext = resolveHostContext(hostname);

  if (hostContext.type === 'super') {
    redirect('/plans');
  }

  return <TenantShell />;
}
