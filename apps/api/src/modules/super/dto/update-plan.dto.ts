import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { PlanStatusDto } from './plan-status.enum';

export class UpdatePlanDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  price_monthly?: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  price_yearly?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  product_limit?: number;

  @IsBoolean()
  @IsOptional()
  is_active?: boolean;

  @IsEnum(PlanStatusDto)
  @IsOptional()
  status?: PlanStatusDto;
}
