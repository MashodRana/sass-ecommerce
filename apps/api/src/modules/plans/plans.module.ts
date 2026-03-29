import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { PlansController } from './plans.controller';

@Module({
  imports: [PrismaModule],
  controllers: [PlansController],
})
export class PlansModule {}
