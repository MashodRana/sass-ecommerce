import { ForbiddenException, Injectable, NestMiddleware, NotFoundException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { PrismaService } from '../../modules/prisma/prisma.service';
import { TenantStatus } from '../../generated/prisma/client';

@Injectable()
export class TenantResolverMiddleware implements NestMiddleware {
  constructor(private readonly prisma: PrismaService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    const host = req.headers.host;
    if (!host) {
      return next();
    }

    // Extract subdomain
    // Expected formats: 
    // admin.platform.test (Super Admin)
    // tenant1.platform.test (Tenant Storefront/Admin)
    // localhost:3001 (Dev)
    
    const parts = host.split('.');
    
    // Simple logic for dev platform.test or *.platform.test
    // If it's localhost, we might want a header for testing or just default to null
    if (host.includes('localhost')) {
       const tenantHeader = req.headers['x-tenant-id'] as string;
       if (tenantHeader) {
          const tenant = await this.prisma.tenant.findUnique({
            where: { subdomain: tenantHeader },
          });
          if (tenant) {
            if (tenant.status === TenantStatus.SUSPENDED) {
              throw new ForbiddenException('Tenant is suspended');
            }
            (req as any).tenant = tenant;
          }
       }
       return next();
    }

    if (parts.length >= 3) {
      const subdomain = parts[0];
      
      if (subdomain === 'admin') {
        // Super Admin - No specific tenant
        (req as any).isSuperAdminPath = true;
      } else {
        const tenant = await this.prisma.tenant.findUnique({
          where: { subdomain },
        });

        if (!tenant) {
           throw new NotFoundException(`Tenant ${subdomain} not found`);
        }

        if (tenant.status === TenantStatus.SUSPENDED) {
          throw new ForbiddenException('Tenant is suspended');
        }

        (req as any).tenant = tenant;
      }
    }

    next();
  }
}
