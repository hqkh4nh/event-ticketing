import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

import { Prisma } from '../../generated/prisma';
import { PrismaService } from '../../prisma/prisma.service';
import { locales, type AssistantLocale } from './assistant.dto';
import {
  contentHash,
  embeddingText,
  eventContent,
  supportEntries,
  type KnowledgeEntry,
} from './content/knowledge-content';
import { OpenAiClient } from './openai.client';
import { cosine, keywordScore } from './retrieval';

const publicEventSelect = {
  id: true,
  title: true,
  description: true,
  city: true,
  venue: true,
  category: true,
  startAt: true,
} satisfies Prisma.EventSelect;

@Injectable()
export class KnowledgeService {
  private readonly logger = new Logger(KnowledgeService.name);
  private indexing = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly provider: OpenAiClient,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async refresh(): Promise<void> {
    if (!this.provider.embeddingEnabled) return;
    try {
      await this.reindex();
    } catch {
      this.logger.warn('Assistant index refresh failed.');
    }
  }

  async reindex(): Promise<number> {
    if (!this.provider.embeddingEnabled)
      throw new Error(
        'Configure an API key for OpenAI-compatible embeddings before indexing.',
      );
    if (this.indexing) return 0;
    this.indexing = true;
    try {
      const events = await this.publicEvents();
      const entries = [
        ...locales.flatMap(supportEntries),
        ...events.map((event) => ({
          key: `event:${event.id}`,
          ...eventContent(event),
        })),
      ];
      const stored = new Map(
        (
          await this.prisma.assistantEmbedding.findMany({
            select: { key: true, contentHash: true, model: true },
          })
        ).map((row) => [row.key, row]),
      );
      const pending = entries
        .map((entry) => {
          const text = embeddingText(entry);
          return { key: entry.key, text, hash: contentHash(text) };
        })
        .filter(({ key, hash }) => {
          const current = stored.get(key);
          return (
            current?.contentHash !== hash ||
            current.model !== this.provider.embeddingProfile
          );
        });

      await this.prisma.assistantEmbedding.deleteMany({
        where: { key: { notIn: entries.map(({ key }) => key) } },
      });

      for (let offset = 0; offset < pending.length; offset += 3) {
        const results = await Promise.allSettled(
          pending.slice(offset, offset + 3).map(async ({ key, text, hash }) => {
            const vector = await this.provider.embed(text);
            const data = {
              contentHash: hash,
              model: this.provider.embeddingProfile,
              vector,
            };
            await this.prisma.assistantEmbedding.upsert({
              where: { key },
              create: { key, ...data },
              update: data,
            });
          }),
        );
        if (results.some((result) => result.status === 'rejected')) {
          throw new Error(
            'Assistant embedding batch failed. Run indexing again to resume.',
          );
        }
      }
      return pending.length;
    } finally {
      this.indexing = false;
    }
  }

  publicEvents(filters: Prisma.EventWhereInput = {}) {
    return this.prisma.event.findMany({
      where: {
        AND: [{ status: 'PUBLISHED', startAt: { gte: new Date() } }, filters],
      },
      select: publicEventSelect,
      orderBy: { startAt: 'asc' },
    });
  }

  async search(
    query: string,
    locale: AssistantLocale,
    eventId?: string,
    signal?: AbortSignal,
    mode: 'semantic' | 'keyword' = 'semantic',
  ): Promise<KnowledgeEntry[]> {
    const matches = await this.rank(
      supportEntries(locale),
      query,
      signal,
      mode,
    );
    if (!eventId) return matches;
    const [event] = await this.publicEvents({ id: eventId });
    if (!event) return matches;
    return [
      {
        key: `event:${event.id}`,
        id: event.id,
        kind: 'event',
        locale,
        ...eventContent(event),
      },
      ...matches.slice(0, 2),
    ];
  }

  async rank<T extends { key: string; title: string; text: string }>(
    entries: T[],
    query: string,
    signal?: AbortSignal,
    mode: 'semantic' | 'keyword' = 'semantic',
  ): Promise<T[]> {
    if (!query.trim()) return entries.slice(0, 3);
    const stored =
      mode === 'semantic' && this.provider.embeddingEnabled && entries.length
        ? await this.prisma.assistantEmbedding.findMany({
            where: {
              key: { in: entries.map(({ key }) => key) },
              model: this.provider.embeddingProfile,
            },
          })
        : [];
    const vectors = new Map(stored.map((row) => [row.key, row]));
    const queryVector = stored.length
      ? await this.provider.embed(query, signal)
      : [];
    const candidates = entries.flatMap((entry) => {
      const vector = vectors.get(entry.key);
      const keyword = keywordScore(query, embeddingText(entry));
      if (
        vector &&
        vector.vector.length === queryVector.length &&
        vector.contentHash === contentHash(embeddingText(entry))
      ) {
        const similarity = cosine(queryVector, vector.vector);
        if (similarity >= 0.35 || keyword >= 0.6) {
          return [{ entry, score: similarity + 0.15 * keyword }];
        }
        return [];
      }
      return keyword >= 0.34 ? [{ entry, score: 0.35 * keyword }] : [];
    });
    return candidates
      .sort((left, right) => right.score - left.score)
      .slice(0, 3)
      .map(({ entry }) => entry);
  }
}
