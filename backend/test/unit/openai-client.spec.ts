import { ConfigService } from '@nestjs/config';

import { OpenAiClient } from '../../src/modules/assistant/openai.client';

const chat = 'https://chat.example.test/api/v1';
const embeddings = 'https://embed.example.test/v1';
const settings = {
  OPENAI_API_KEY: 'test-chat-key',
  OPENAI_BASE_URL: chat + '/',
  OPENAI_CHAT_MODEL: 'publisher/chat-model',
  OPENAI_EMBEDDING_MODEL: 'publisher/embed-model',
};

describe('OpenAI-compatible assistant SDK transport', () => {
  const signal = new AbortController().signal;

  afterEach(() => jest.restoreAllMocks());

  it('sends chat and embeddings to independently configured endpoints', async () => {
    const fetch = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        Response.json({
          choices: [{ message: { role: 'assistant', content: 'reply' } }],
        }),
      )
      .mockResolvedValueOnce(
        Response.json({ data: [{ embedding: [0.1, 0.2] }] }),
      );
    const client = new OpenAiClient(
      new ConfigService({
        ...settings,
        OPENAI_EMBEDDING_BASE_URL: embeddings,
        OPENAI_EMBEDDING_API_KEY: 'test-embedding-key',
        OPENAI_EMBEDDING_DIMENSIONS: 2,
      }),
    );

    await expect(
      client.generate(
        { messages: [{ role: 'user', content: 'hello' }] },
        signal,
      ),
    ).resolves.toMatchObject({ content: 'reply' });
    await expect(client.embed('public document', signal)).resolves.toEqual([
      0.1, 0.2,
    ]);

    const [chatUrl, chatOptions] = fetch.mock.calls[0];
    expect(String(chatUrl)).toBe(chat + '/chat/completions');
    expect(new Headers(chatOptions?.headers).get('authorization')).toBe(
      'Bearer test-chat-key',
    );
    expect(JSON.parse(chatOptions?.body as string)).toEqual({
      model: 'publisher/chat-model',
      messages: [{ role: 'user', content: 'hello' }],
      max_tokens: 1200,
    });
    const [embeddingUrl, embeddingOptions] = fetch.mock.calls[1];
    expect(String(embeddingUrl)).toBe(embeddings + '/embeddings');
    expect(new Headers(embeddingOptions?.headers).get('authorization')).toBe(
      'Bearer test-embedding-key',
    );
    expect(JSON.parse(embeddingOptions?.body as string)).toEqual({
      model: 'publisher/embed-model',
      input: 'public document',
      encoding_format: 'float',
      dimensions: 2,
    });
  });

  it('reuses a shared gateway and omits dimensions when left blank', async () => {
    const fetch = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        Response.json({ data: [{ embedding: [0.1, 0.2, 0.3] }] }),
      );
    const client = new OpenAiClient(
      new ConfigService({ ...settings, OPENAI_EMBEDDING_DIMENSIONS: '' }),
    );

    await expect(client.embed('question')).resolves.toEqual([0.1, 0.2, 0.3]);
    const [url, options] = fetch.mock.calls[0];
    expect(String(url)).toBe(chat + '/embeddings');
    expect(new Headers(options?.headers).get('authorization')).toBe(
      'Bearer test-chat-key',
    );
    expect(JSON.parse(options?.body as string)).not.toHaveProperty(
      'dimensions',
    );
  });

  it('requires a separate key when the embedding origin changes', async () => {
    const fetch = jest.spyOn(globalThis, 'fetch');
    const client = new OpenAiClient(
      new ConfigService({ ...settings, OPENAI_EMBEDDING_BASE_URL: embeddings }),
    );
    expect(client.chatEnabled).toBe(true);
    expect(client.embeddingEnabled).toBe(false);
    await expect(client.embed('question')).rejects.toMatchObject({
      code: 'AI_EMBEDDINGS_DISABLED',
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('identifies embedding indexes by endpoint, model, and dimensions', () => {
    const profile = (overrides = {}) =>
      new OpenAiClient(new ConfigService({ ...settings, ...overrides }))
        .embeddingProfile;
    expect(
      profile({
        OPENAI_BASE_URL: chat,
        OPENAI_API_KEY: 'different-key',
        OPENAI_CHAT_MODEL: 'alternate',
      }),
    ).toBe(profile());
    expect(profile({ OPENAI_EMBEDDING_BASE_URL: embeddings })).not.toBe(
      profile(),
    );
    expect(profile({ OPENAI_EMBEDDING_MODEL: 'alternate' })).not.toBe(
      profile(),
    );
    expect(profile({ OPENAI_EMBEDDING_DIMENSIONS: 384 })).not.toBe(profile());
    expect(profile()).not.toBe('gemini-embedding-2');
  });

  it('returns a sanitized error for marketplace limits without retrying', async () => {
    const fetch = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        Response.json(
          { error: { message: 'provider details' } },
          { status: 429 },
        ),
      );
    const client = new OpenAiClient(new ConfigService(settings));
    await expect(client.embed('question')).rejects.toMatchObject({
      code: 'AI_HTTP_429',
      message: 'AI_HTTP_429',
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
