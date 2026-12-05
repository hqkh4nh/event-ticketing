import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import type {
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionMessage,
} from 'openai/resources/chat/completions';

import { contentHash } from './content/knowledge-content';

const defaultBaseUrl = 'https://api.openai.com/v1';

export class AssistantProviderError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

@Injectable()
export class OpenAiClient {
  private readonly chatClient?: OpenAI;
  private readonly embeddingClient?: OpenAI;
  private readonly chatModel: string;
  private readonly embeddingModel: string;
  private readonly dimensions?: number;
  private readonly chatTokenLimit:
    { max_completion_tokens: number } | { max_tokens: number };
  readonly embeddingProfile: string;

  constructor(config: ConfigService) {
    const baseUrl = (
      config.get<string>('OPENAI_BASE_URL') || defaultBaseUrl
    ).replace(/\/+$/, '');
    const embeddingUrl = (
      config.get<string>('OPENAI_EMBEDDING_BASE_URL') || baseUrl
    ).replace(/\/+$/, '');
    const key = config.get<string>('OPENAI_API_KEY');
    const embeddingKey =
      config.get<string>('OPENAI_EMBEDDING_API_KEY') ||
      (embeddingUrl === baseUrl ? key : undefined);

    this.chatModel = config.get<string>('OPENAI_CHAT_MODEL') ?? 'gpt-4.1-mini';
    this.embeddingModel =
      config.get<string>('OPENAI_EMBEDDING_MODEL') ?? 'text-embedding-3-small';
    this.dimensions =
      config.get<number | ''>('OPENAI_EMBEDDING_DIMENSIONS') || undefined;
    const maxTokens = config.get<number>('OPENAI_CHAT_MAX_TOKENS') ?? 1200;
    this.chatTokenLimit =
      baseUrl === defaultBaseUrl
        ? { max_completion_tokens: maxTokens }
        : { max_tokens: maxTokens };
    this.embeddingProfile = `openai:${contentHash(JSON.stringify([embeddingUrl, this.embeddingModel, this.dimensions]))}`;
    this.chatClient = key ? this.createClient(key, baseUrl) : undefined;
    if (embeddingKey) {
      this.embeddingClient =
        embeddingKey === key && embeddingUrl === baseUrl
          ? this.chatClient
          : this.createClient(embeddingKey, embeddingUrl);
    }
  }

  get chatEnabled(): boolean {
    return !!this.chatClient;
  }

  get embeddingEnabled(): boolean {
    return !!this.embeddingClient;
  }

  async generate(
    body: Omit<ChatCompletionCreateParamsNonStreaming, 'model'>,
    signal: AbortSignal,
  ): Promise<ChatCompletionMessage> {
    const client = this.chatClient;
    if (!client) throw new AssistantProviderError('AI_CHAT_DISABLED');
    return this.request(async () => {
      const response = await client.chat.completions.create(
        {
          ...body,
          model: this.chatModel,
          ...this.chatTokenLimit,
        },
        { signal },
      );
      const message = response.choices?.[0]?.message;
      if (!message?.content && !message?.tool_calls?.length) {
        throw new AssistantProviderError('EMPTY_MODEL_RESPONSE');
      }
      return message;
    });
  }

  async embed(text: string, signal?: AbortSignal): Promise<number[]> {
    const client = this.embeddingClient;
    if (!client) throw new AssistantProviderError('AI_EMBEDDINGS_DISABLED');
    return this.request(async () => {
      const response = await client.embeddings.create(
        {
          model: this.embeddingModel,
          input: text,
          encoding_format: 'float',
          ...(this.dimensions === undefined
            ? {}
            : { dimensions: this.dimensions }),
        },
        { signal },
      );
      const vector = response.data?.[0]?.embedding;
      if (
        !Array.isArray(vector) ||
        !vector.length ||
        (this.dimensions !== undefined && vector.length !== this.dimensions) ||
        !vector.every(Number.isFinite)
      ) {
        throw new AssistantProviderError('INVALID_EMBEDDING');
      }
      return vector;
    });
  }

  private createClient(apiKey: string, baseURL: string) {
    return new OpenAI({
      apiKey,
      baseURL,
      timeout: 12_000,
      maxRetries: 0,
      logLevel: 'off',
      ...(baseURL === defaultBaseUrl
        ? {}
        : { organization: null, project: null }),
    });
  }

  private async request<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (error instanceof AssistantProviderError) throw error;
      if (
        error instanceof OpenAI.APIConnectionTimeoutError ||
        error instanceof OpenAI.APIUserAbortError
      ) {
        throw new AssistantProviderError('AI_TIMEOUT');
      }
      if (error instanceof OpenAI.APIError && error.status) {
        throw new AssistantProviderError(`AI_HTTP_${error.status}`);
      }
      throw new AssistantProviderError('AI_CONNECTION_FAILED');
    }
  }
}
