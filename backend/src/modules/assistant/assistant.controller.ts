import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { CurrentUserData } from '../auth/jwt.strategy';
import { AssistantChatDto, AssistantResponseDto } from './assistant.dto';
import { AssistantService } from './assistant.service';

@ApiTags('assistant')
@ApiBearerAuth()
@UseGuards(RolesGuard)
@Roles('ATTENDEE')
@Controller('assistant')
export class AssistantController {
  constructor(private readonly assistant: AssistantService) {}

  @Post('chat')
  @HttpCode(200)
  @ApiOperation({ summary: 'Ask the eTicket attendee assistant' })
  @ApiOkResponse({ type: AssistantResponseDto })
  chat(
    @Body() dto: AssistantChatDto,
    @CurrentUser() user: CurrentUserData,
  ): Promise<AssistantResponseDto> {
    return this.assistant.chat(dto, user.id);
  }
}
