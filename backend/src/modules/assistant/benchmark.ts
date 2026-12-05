import { NestFactory } from '@nestjs/core';
import { performance } from 'node:perf_hooks';

import { AppModule } from '../../app.module';
import type { AssistantLocale } from './assistant.dto';
import { AssistantService } from './assistant.service';
import cases from './benchmark-cases.json';
import { eventContent } from './content/knowledge-content';
import { KnowledgeService } from './knowledge.service';

type BenchmarkCase = [AssistantLocale, string, string | null, 'catalog'?];
type Measurement = { correct: boolean; durationMs: number };

function metrics(results: Measurement[]) {
  const durations = results
    .map(({ durationMs }) => durationMs)
    .sort((a, b) => a - b);
  const percentile = (p: number) =>
    Math.round(durations[Math.ceil(p * durations.length) - 1]);
  return {
    matches: results.filter(({ correct }) => correct).length,
    total: results.length,
    p50Ms: percentile(0.5),
    p95Ms: percentile(0.95),
  };
}

async function measure<T>(run: () => Promise<T>) {
  const start = performance.now();
  const result = await run();
  return { result, durationMs: performance.now() - start };
}

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  try {
    const knowledge = app.get(KnowledgeService);
    const assistant = app.get(AssistantService);
    await knowledge.reindex();
    const events = (await knowledge.publicEvents()).map((event) => ({
      key: `event:${event.id}`,
      ...eventContent(event),
    }));
    const keyword: Measurement[] = [];
    const semantic: Measurement[] = [];
    const grounded: Measurement[] = [];
    for (const [index, [locale, message, expected, scope]] of (
      cases as BenchmarkCase[]
    ).entries()) {
      const evaluate = async (mode: 'keyword' | 'semantic') => {
        const { result, durationMs } = await measure(() =>
          scope === 'catalog'
            ? knowledge.rank(events, message, 'search result', undefined, mode)
            : knowledge.search(message, locale, undefined, undefined, mode),
        );
        const keys = result.map(({ key }) =>
          scope === 'catalog' ? key : key.slice(locale.length + 1),
        );
        const correct = expected ? keys.includes(expected) : !keys.length;
        return { keys, correct, durationMs };
      };

      const baseline = await evaluate('keyword');
      const vector = await evaluate('semantic');
      const { result, durationMs } = await measure(() =>
        assistant.chat({ locale, message }, `benchmark-${index}`),
      );
      const citations = result.sources.map(({ kind, id }) => `${kind}:${id}`);
      const correct = expected
        ? result.status === 'answered' && citations.includes(expected)
        : result.status === 'needs_context' && !citations.length;
      keyword.push(baseline);
      semantic.push(vector);
      grounded.push({ correct, durationMs });

      console.log(
        JSON.stringify({
          message,
          expected,
          baseline: baseline.keys,
          semantic: vector.keys,
          status: result.status,
          citations,
          answer: result.answer,
        }),
      );
    }
    console.log(
      JSON.stringify(
        {
          keywordTop3: metrics(keyword),
          semanticTop3: metrics(semantic),
          expectedCitations: metrics(grounded),
        },
        null,
        2,
      ),
    );
  } finally {
    await app.close();
  }
}

void main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Assistant benchmark failed.',
  );
  process.exitCode = 1;
});
