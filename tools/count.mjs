import { readdirSync, readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
const rows = {};
function inspect(dir) {
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, item.name);
    if (item.isDirectory()) {
      inspect(path);
      continue;
    }
    if (!['.ts', '.css', '.html', '.mjs'].includes(extname(item.name))) continue;
    const text = readFileSync(path, 'utf8').trimEnd();
    const key = dir + ' ' + extname(item.name);
    const row = (rows[key] ??= {
      files: 0,
      physical: 0,
      blank: 0,
      comments: 0,
      source: 0,
    });
    row.files++;
    let block = false;
    for (const line of text.split(/\r?\n/)) {
      const s = line.trim();
      row.physical++;
      if (!s) row.blank++;
      else if (
        block ||
        s.startsWith('//') ||
        s.startsWith('/*') ||
        s.startsWith('<!--')
      ) {
        if (s.startsWith('/*') || s.startsWith('<!--')) block = true;
        if (s.endsWith('*/') || s.endsWith('-->')) block = false;
        row.comments++;
      } else row.source++;
    }
  }
}
inspect('src');
inspect('tests');
inspect('tools');
console.table(rows);
const sum = (predicate) =>
  Object.entries(rows)
    .filter(([k]) => predicate(k))
    .reduce((s, [, v]) => s + v.source, 0);
console.log(
  'Runtime source excluding blank lines and standalone comments:',
  sum((k) => k.startsWith('src')),
);
console.log(
  'Of which TypeScript:',
  sum((k) => k.startsWith('src') && k.endsWith('.ts')),
);
console.log(
  'Tests and development tools:',
  sum((k) => !k.startsWith('src')),
);
console.log(
  'Total source:',
  sum(() => true),
);
