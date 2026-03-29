import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { Prisma, SubscriptionStatus, TenantStatus } from '../../generated/prisma/client';
import { PlanStatusDto, PlanViewStatus } from './dto/plan-status.enum';

@Injectable()
export class SuperService {
  constructor(private readonly prisma: PrismaService) {}

  createPlan(dto: CreatePlanDto) {
    const isActive = this.resolvePlanIsActive(dto.is_active, dto.status);

    return this.prisma.plan.create({
      data: {
        name: dto.name,
        price_monthly: dto.price_monthly,
        price_yearly: dto.price_yearly,
        product_limit: dto.product_limit,
        is_active: isActive,
      },
    }).then((plan) => this.withPlanStatus(plan));
  }

  async getPlans(includeDeleted = true) {
    const plans = await this.prisma.plan.findMany({
      where: includeDeleted ? undefined : { deleted_at: null },
      orderBy: { createdAt: 'desc' },
    });

    return plans.map((plan) => this.withPlanStatus(plan));
  }

  async updatePlan(id: string, dto: UpdatePlanDto) {
    await this.assertPlanExists(id);

    const isActive = this.resolvePlanIsActive(dto.is_active, dto.status, true);

    const updateData: Prisma.PlanUpdateInput = {
      name: dto.name,
      price_monthly: dto.price_monthly,
      price_yearly: dto.price_yearly,
      product_limit: dto.product_limit,
    };

    if (typeof isActive === 'boolean') {
      updateData.is_active = isActive;
    }

    return this.prisma.plan.update({
      where: { id },
      data: updateData,
    }).then((plan) => this.withPlanStatus(plan));
  }

  async deletePlan(id: string) {
    await this.assertPlanExists(id);

    const activeSubscriptions = await this.prisma.subscription.count({
      where: {
        plan_id: id,
        status: SubscriptionStatus.ACTIVE,
      },
    });

    if (activeSubscriptions > 0) {
      const plan = await this.prisma.plan.update({
        where: { id },
        data: {
          is_active: false,
          deleted_at: new Date(),
        },
      });

      return {
        mode: 'soft_delete',
        message: 'Plan has active subscribers and was soft deleted.',
        plan: this.withPlanStatus(plan),
      };
    }

    await this.prisma.plan.delete({ where: { id } });

    return {
      mode: 'hard_delete',
      message: 'Plan permanently deleted.',
      id,
    };
  }

  getTenants() {
    return this.prisma.tenant
      .findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        subscriptions: {
          where: { status: SubscriptionStatus.ACTIVE },
          select: {
            id: true,
            plan_id: true,
            status: true,
            expires_at: true,
          },
        },
      },
    })
      .then((tenants) => tenants.map((tenant) => this.withTenantStatus(tenant)));
  }

  async suspendTenant(id: string) {
    await this.assertTenantExists(id);

    return this.prisma.tenant
      .update({
      where: { id },
      data: { status: TenantStatus.SUSPENDED },
    })
      .then((tenant) => this.withTenantStatus(tenant));
  }

  async activateTenant(id: string) {
    await this.assertTenantExists(id);

    return this.prisma.tenant
      .update({
      where: { id },
      data: { status: TenantStatus.ACTIVE },
    })
      .then((tenant) => this.withTenantStatus(tenant));
  }

  private async assertPlanExists(id: string) {
    const plan = await this.prisma.plan.findUnique({ where: { id } });
    if (!plan) {
      throw new NotFoundException('Plan not found');
    }
  }

  private async assertTenantExists(id: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id } });
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }
  }

  private resolvePlanIsActive(
    isActive?: boolean,
    status?: PlanStatusDto,
    allowUndefined = false,
  ): boolean | undefined {
    if (status) {
      return status === PlanStatusDto.ACTIVE;
    }

    if (typeof isActive === 'boolean') {
      return isActive;
    }

    if (allowUndefined) {
      return undefined;
    }

    return true;
  }

  private withPlanStatus<T extends { is_active: boolean; deleted_at: Date | null }>(plan: T) {
    let status: PlanViewStatus;
    if (plan.deleted_at) {
      status = PlanViewStatus.DELETED;
    } else if (plan.is_active) {
      status = PlanViewStatus.ACTIVE;
    } else {
      status = PlanViewStatus.INACTIVE;
    }

    return {
      ...plan,
      status,
    };
  }

  private withTenantStatus<
    T extends {
      status: TenantStatus;
      subscriptions?: Array<{ status: SubscriptionStatus }>;
    },
  >(tenant: T) {
    return {
      ...tenant,
      status: tenant.status.toLowerCase(),
      subscriptions: tenant.subscriptions?.map((subscription) => ({
        ...subscription,
        status: subscription.status.toLowerCase(),
      })),
    };
  }
}
