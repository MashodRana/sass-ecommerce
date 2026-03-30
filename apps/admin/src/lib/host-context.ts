export type HostContext =
  | {
      type: 'super';
    }
  | {
      type: 'tenant';
      subdomain: string;
    };

const RESERVED_SUBDOMAINS = new Set(['admin', 'www']);

export function resolveHostContext(hostname: string | null | undefined): HostContext {
  if (!hostname) {
    return { type: 'super' };
  }

  if (hostname === 'localhost') {
    return { type: 'super' };
  }

  if (hostname.endsWith('.localhost')) {
    const subdomain = hostname.slice(0, -'.localhost'.length);

    if (!subdomain || RESERVED_SUBDOMAINS.has(subdomain)) {
      return { type: 'super' };
    }

    return {
      type: 'tenant',
      subdomain,
    };
  }

  const parts = hostname.split('.');
  if (parts.length < 3) {
    return { type: 'super' };
  }

  const subdomain = parts[0];

  if (RESERVED_SUBDOMAINS.has(subdomain)) {
    return { type: 'super' };
  }

  return {
    type: 'tenant',
    subdomain,
  };
}

export function getBrowserHostContext(): HostContext {
  if (typeof window === 'undefined') {
    return { type: 'super' };
  }

  return resolveHostContext(window.location.hostname);
}
