import { IsEmail, IsString, Matches, MinLength } from 'class-validator';

export class CreateTenantDto {
  @IsString()
  name: string;

  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message:
      'Subdomain can only contain lowercase letters, numbers, and single hyphens between characters',
  })
  subdomain: string;

  @IsString()
  plan_id: string;

  @IsEmail()
  admin_email: string;

  @IsString()
  @MinLength(8)
  admin_password: string;
}
