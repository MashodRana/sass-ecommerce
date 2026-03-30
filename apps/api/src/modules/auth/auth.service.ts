import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Role, TenantStatus } from '../../generated/prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto, tenantId?: string) {
    const existingUser = await this.prisma.user.findFirst({
      where: {
        email: dto.email,
        tenant_id: tenantId || null,
      },
    });

    if (existingUser) {
      throw new ConflictException('User already exists for this tenant');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: hashedPassword,
        role: dto.role || Role.CUSTOMER,
        tenant_id: tenantId || null,
      },
    });

    return this.generateToken(user);
  }

  async login(
    dto: LoginDto,
    context?: {
      tenantId?: string;
      isSuperAdminPath?: boolean;
    },
  ) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const tenantId = context?.tenantId;
    const user = await this.prisma.user.findFirst({
      where: {
        email: normalizedEmail,
        tenant_id: tenantId || null,
      },
      include: {
        tenant: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (tenantId) {
      if (user.role !== Role.TENANT_ADMIN) {
        throw new ForbiddenException('Only tenant admin accounts can log in here');
      }

      if (!user.tenant || user.tenant.status !== TenantStatus.ACTIVE) {
        throw new ForbiddenException('Tenant is suspended');
      }
    } else if (context?.isSuperAdminPath || user.role === Role.SUPER_ADMIN) {
      if (user.role !== Role.SUPER_ADMIN) {
        throw new ForbiddenException('Only super admin accounts can log in here');
      }
    }

    return this.generateToken(user);
  }

  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        auth_version: {
          increment: 1,
        },
      },
    });

    return {
      message: 'Logged out successfully',
    };
  }

  private generateToken(user: any) {
    const payload = {
      email: user.email,
      sub: user.id,
      role: user.role,
      tenantId: user.tenant_id,
      authVersion: user.auth_version,
    };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenant_id,
        authVersion: user.auth_version,
        setupCompleted: user.tenant?.setup_completed ?? null,
      },
    };
  }
}
