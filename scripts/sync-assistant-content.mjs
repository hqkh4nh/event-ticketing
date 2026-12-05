
import { readFileSync, writeFileSync } from 'node:fs';

const locales = ['vi', 'en'];
const documents = Object.fromEntries(locales.map((locale) => {
  const source = new URL(`../app/src/i18n/locales/support-${locale}.json`, import.meta.url);
  return [locale, JSON.parse(readFileSync(source, 'utf8'))];
}));

for (const [group, getItems, fields] of [
  ['FAQ', (support) => support.help.items, ['question', 'answer']],
  ['terms', (support) => support.terms.sections, ['title', 'body']],
  ['privacy', (support) => support.privacy.sections, ['title', 'body']],
]) {
  const vi = getItems(documents.vi);
  const en = getItems(documents.en);
  const ids = Object.keys(vi);
  if (ids.length !== Object.keys(en).length || ids.some((id) => !Object.hasOwn(en, id))) {
    throw new Error(`The Vietnamese and English ${group} must use the same item IDs.`);
  }
  for (const id of ids) {
    if (!/^[a-z][a-zA-Z0-9]*$/.test(id) || fields.some((key) =>
      [vi[id]?.[key], en[id]?.[key]].some((value) => typeof value !== 'string' || !value.trim()),
    )) {
      throw new Error(`Invalid ${group} item: ${id}.`);
    }
  }
}

for (const locale of locales) {
  const destination = new URL(`../backend/src/modules/assistant/content/support-${locale}.json`, import.meta.url);
  const content = JSON.stringify(documents[locale], null, 2) + '\n';
  if (process.argv.includes('--check')) {
    const snapshot = readFileSync(destination, 'utf8').replaceAll('\r\n', '\n');
    if (snapshot !== content) {
      throw new Error(`Support content for ${locale} changed. Run node scripts/sync-assistant-content.mjs.`);
    }
  } else {
    writeFileSync(destination, content);
  }
}
