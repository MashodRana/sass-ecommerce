'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/api';
import { clearAuthSession } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

export function SuperNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const links = [
    { href: '/plans', label: 'Plans' },
    { href: '/tenants', label: 'Tenants' },
  ];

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
      router.replace('/login');
      setIsLoggingOut(false);
    }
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
      <Button onClick={logout} variant="outline" size="sm" disabled={isLoggingOut}>
        {isLoggingOut ? 'Logging out...' : 'Logout'}
      </Button>
    </div>
  );
}
