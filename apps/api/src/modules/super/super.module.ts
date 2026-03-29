import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { SuperController } from './super.controller';
import { SuperService } from './super.service';

@Module({
  imports: [PrismaModule],
  controllers: [SuperController],
  providers: [SuperService],
})
export class SuperModule {}
