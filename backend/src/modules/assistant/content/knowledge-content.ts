import { createHash } from 'node:crypto';

import type { AssistantLocale, AssistantSourceDto } from '../assistant.dto';
import en from './support-en.json';
import vi from './support-vi.json';

const documents = { en, vi };

export type KnowledgeEntry = AssistantSourceDto & {
  key: string;
  locale: AssistantLocale;
  text: string;
};

export function supportEntries(locale: AssistantLocale): KnowledgeEntry[] {
  const content = documents[locale];
  const faq: KnowledgeEntry[] = Object.entries(content.help.items).map(
    ([id, item]) => ({
      key: `${locale}:help:${id}`,
      locale,
      kind: 'help',
      id,
      title: item.question,
      text: item.answer,
    }),
  );

  for (const kind of ['terms', 'privacy'] as const) {
    const document = content[kind];
    for (const [id, section] of Object.entries(document.sections)) {
      faq.push({
        key: `${locale}:${kind}:${id}`,
        locale,
        kind,
        id,
        title: section.title,
        text: section.body,
      });
    }
  }

  return faq;
}

export const eventContent = (event: {
  title: string;
  description: string;
  city: string;
  venue: string;
  category: string;
}) => ({
  title: event.title,
  text: `${event.city} | ${event.venue} | ${event.category}\n${event.description}`.slice(
    0,
    4500,
  ),
});

export const contentHash = (text: string) =>
  createHash('sha256').update(text).digest('hex');

export const embeddingText = (entry: { title: string; text: string }) =>
  `title: ${entry.title} | text: ${entry.text}`;
