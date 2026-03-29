'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearAccessToken } from '@/lib/auth';
import { Button } from '@/components/ui/button';

export function SuperNav() {
  const pathname = usePathname();
  const router = useRouter();

  const links = [
    { href: '/plans', label: 'Plans' },
    { href: '/tenants', label: 'Tenants' },
  ];

  function logout() {
    clearAccessToken();
    router.replace('/login');
  }

  return (
    <div className="mb-8 flex items-center justify-between border-b border-gray-200 pb-4">
      <div className="flex items-center gap-4 text-sm font-medium">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={pathname === link.href ? 'text-blue-700' : 'text-gray-600 hover:text-gray-900'}
          >
            {link.label}
          </Link>
        ))}
      </div>
      <Button onClick={logout} variant="outline" size="sm">
        Logout
      </Button>
    </div>
  );
}
