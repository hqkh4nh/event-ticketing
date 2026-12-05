import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const embeddingModel = 'gemini-embedding-2';
export const embeddingDimensions = 768;

export type GeminiPart = {
  text?: string;
  thought?: boolean;
  thoughtSignature?: string;
  functionCall?: { name: string; args?: Record<string, unknown>; id?: string };
  functionResponse?: { name: string; response: object; id?: string };
};

export type GeminiContent = { role: 'user' | 'model'; parts: GeminiPart[] };

export class GeminiError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

@Injectable()
export class GeminiClient {
  constructor(private readonly config: ConfigService) {}

  get enabled(): boolean {
    return Boolean(this.config.get<string>('GEMINI_API_KEY'));
  }

  async embed(text: string, signal?: AbortSignal): Promise<number[]> {
    const response = await this.request<{ embedding?: { values?: number[] } }>(
      embeddingModel,
      'embedContent',
      {
        content: { parts: [{ text }] },
        outputDimensionality: embeddingDimensions,
      },
      signal,
    );
    const vector = response.embedding?.values;
    if (
      vector?.length !== embeddingDimensions ||
      !vector.every(Number.isFinite)
    ) {
      throw new GeminiError('INVALID_EMBEDDING');
    }
    return vector;
  }

  async generate(body: object, signal: AbortSignal): Promise<GeminiContent> {
    const response = await this.request<{
      candidates?: { content?: GeminiContent }[];
    }>(
      this.config.get<string>('GEMINI_CHAT_MODEL') ?? 'gemini-3.5-flash-lite',
      'generateContent',
      body,
      signal,
    );
    const content = response.candidates?.[0]?.content;
    if (!content?.parts?.length) throw new GeminiError('EMPTY_MODEL_RESPONSE');
    return { ...content, role: 'model' };
  }

  private async request<T>(
    model: string,
    method: string,
    body: object,
    signal?: AbortSignal,
  ): Promise<T> {
    const key = this.config.get<string>('GEMINI_API_KEY');
    if (!key) throw new GeminiError('GEMINI_DISABLED');
    try {
      const timeout = AbortSignal.timeout(12_000);
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:${method}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': key,
          },
          body: JSON.stringify(body),
          signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
        },
      );
      if (!response.ok) throw new GeminiError(`GEMINI_HTTP_${response.status}`);
      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof GeminiError) throw error;
      throw new GeminiError(
        error instanceof Error &&
          ['AbortError', 'TimeoutError'].includes(error.name)
          ? 'GEMINI_TIMEOUT'
          : 'GEMINI_CONNECTION_FAILED',
      );
    }
  }
}
