import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { EventsModule } from '../events/events.module';
import { OrdersModule } from '../orders/orders.module';
import { AssistantController } from './assistant.controller';
import { AssistantService } from './assistant.service';
import { AssistantToolsService } from './assistant-tools.service';
import { GeminiClient } from './gemini.client';
import { KnowledgeService } from './knowledge.service';

@Module({
  imports: [AuthModule, EventsModule, OrdersModule],
  controllers: [AssistantController],
  providers: [
    AssistantService,
    AssistantToolsService,
    GeminiClient,
    KnowledgeService,
  ],
})
export class AssistantModule {}
