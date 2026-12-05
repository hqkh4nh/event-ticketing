
import { apiFetch } from '@/lib/api/client';
import type { components, paths } from '@/lib/api/schema';

export type AssistantChat = components['schemas']['AssistantChatDto'];
export type AssistantResponse = components['schemas']['AssistantResponseDto'];
export type AssistantAction = components['schemas']['AssistantActionDto'];
export type AssistantSource = components['schemas']['AssistantSourceDto'];

type ChatOperation = paths['/api/assistant/chat']['post'];

export function askAssistant(body: ChatOperation['requestBody']['content']['application/json']) {
  return apiFetch<AssistantResponse>('/assistant/chat', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
