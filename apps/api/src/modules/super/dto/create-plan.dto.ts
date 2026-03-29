import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { PlanStatusDto } from './plan-status.enum';

export class CreatePlanDto {
  @IsString()
  name: string;

  @IsInt()
  @Min(0)
  price_monthly: number;

  @IsInt()
  @Min(0)
  price_yearly: number;

  @IsInt()
  @Min(1)
  product_limit: number;

  @IsBoolean()
  @IsOptional()
  is_active?: boolean;

  @IsEnum(PlanStatusDto)
  @IsOptional()
  status?: PlanStatusDto;
}
