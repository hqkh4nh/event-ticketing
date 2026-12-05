import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export const locales = ['vi', 'en'] as const;
export const tools = [
  'search_knowledge',
  'search_events',
  'get_event_details',
  'get_my_orders',
  'prepare_checkout',
] as const;
export type AssistantLocale = (typeof locales)[number];
export type AssistantTool = (typeof tools)[number];

class ChatTurnDto {
  @ApiProperty({ maxLength: 800 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(800)
  message!: string;

  @ApiProperty({ maxLength: 2400 })
  @IsString()
  @MaxLength(2400)
  answer!: string;

  @ApiPropertyOptional({ type: [String], maxItems: 3 })
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(3)
  @IsUUID('all', { each: true })
  eventIds?: string[];
}

export class AssistantChatDto {
  @ApiProperty({ maxLength: 800 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(800)
  message!: string;

  @ApiProperty({ enum: locales })
  @IsIn(locales)
  locale!: AssistantLocale;

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_, value) => value !== undefined)
  @IsUUID()
  eventId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_, value) => value !== undefined)
  @IsUUID()
  orderId?: string;

  @ApiPropertyOptional({ type: [ChatTurnDto], maxItems: 3 })
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(3)
  @ValidateNested({ each: true })
  @Type(() => ChatTurnDto)
  history?: ChatTurnDto[];
}

export class AssistantSourceDto {
  @ApiProperty({ enum: ['help', 'terms', 'privacy', 'event'] })
  kind!: 'help' | 'terms' | 'privacy' | 'event';

  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;
}

export class AssistantTicketDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  priceVnd!: number;

  @ApiProperty()
  quantityRemaining!: number;
}

export class AssistantSelectionDto {
  @ApiProperty({ format: 'uuid' })
  ticketTypeId!: string;

  @ApiProperty({ minimum: 1 })
  quantity!: number;
}

export class AssistantActionDto {
  @ApiProperty({ enum: ['event', 'payment', 'tickets', 'checkout'] })
  kind!: 'event' | 'payment' | 'tickets' | 'checkout';

  @ApiPropertyOptional()
  id?: string;

  @ApiProperty()
  title!: string;

  @ApiPropertyOptional()
  city?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  startAt?: string;

  @ApiPropertyOptional()
  minPriceVnd?: number;

  @ApiPropertyOptional({ type: [AssistantTicketDto] })
  ticketTypes?: AssistantTicketDto[];

  @ApiPropertyOptional({ type: AssistantSelectionDto })
  selection?: AssistantSelectionDto;

  @ApiPropertyOptional({ format: 'date-time' })
  expiresAt?: string;
}

export class AssistantResponseDto {
  @ApiProperty({
    enum: ['answered', 'needs_context', 'unavailable', 'rate_limited'],
  })
  status!: 'answered' | 'needs_context' | 'unavailable' | 'rate_limited';

  @ApiProperty()
  answer!: string;

  @ApiProperty({ type: [AssistantSourceDto] })
  sources!: AssistantSourceDto[];

  @ApiProperty({ type: [AssistantActionDto] })
  actions!: AssistantActionDto[];

  @ApiPropertyOptional({ enum: tools, isArray: true })
  tools?: AssistantTool[];
}
