import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PlanViewStatus } from '../super/dto/plan-status.enum';

@Controller('plans')
export class PlansController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getPublicPlans() {
    const plans = await this.prisma.plan.findMany({
      where: {
        is_active: true,
        deleted_at: null,
      },
      orderBy: { createdAt: 'asc' },
    });

    return plans.map((plan) => ({
      ...plan,
      status: PlanViewStatus.ACTIVE,
    }));
  }
}
