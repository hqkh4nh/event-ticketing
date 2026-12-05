import { NestFactory } from '@nestjs/core';

import { AppModule } from '../../app.module';
import { KnowledgeService } from './knowledge.service';

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const indexed = await app.get(KnowledgeService).reindex();
    console.log(`Indexed ${indexed} updated assistant documents.`);
  } finally {
    await app.close();
  }
}

void main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Assistant indexing failed.',
  );
  process.exitCode = 1;
});
