import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SuperService } from './super.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../generated/prisma/client';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { CreateTenantDto } from './dto/create-tenant.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
@Controller('super')
export class SuperController {
  constructor(private readonly superService: SuperService) {}

  @Post('plans')
  createPlan(@Body() dto: CreatePlanDto) {
    return this.superService.createPlan(dto);
  }

  @Get('plans')
  getPlans(@Query('includeDeleted') includeDeleted?: string) {
    return this.superService.getPlans(includeDeleted !== 'false');
  }

  @Patch('plans/:id')
  updatePlan(@Param('id') id: string, @Body() dto: UpdatePlanDto) {
    return this.superService.updatePlan(id, dto);
  }

  @Delete('plans/:id')
  deletePlan(@Param('id') id: string) {
    return this.superService.deletePlan(id);
  }

  @Post('tenants')
  createTenant(@Body() dto: CreateTenantDto) {
    return this.superService.createTenant(dto);
  }

  @Get('tenants')
  getTenants() {
    return this.superService.getTenants();
  }

  @Patch('tenants/:id/suspend')
  suspendTenant(@Param('id') id: string) {
    return this.superService.suspendTenant(id);
  }

  @Patch('tenants/:id/activate')
  activateTenant(@Param('id') id: string) {
    return this.superService.activateTenant(id);
  }
}
