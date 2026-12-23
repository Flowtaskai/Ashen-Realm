import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
const root = resolve('dist');
const config = {
  entryPoints: ['src/main.ts'],
  bundle: true,
  write: false,
  outdir: root,
  target: 'es2022',
  format: 'iife',
  minify: true,
  loader: { '.woff2': 'dataurl', '.mp3': 'dataurl' },
  legalComments: 'inline',
  define: { __TEST__: process.argv.includes('--testing') ? 'true' : 'false' },
};
await mkdir(root, { recursive: true });
async function bundle() {
  const result = await build(config);
  const js = result.outputFiles.find((f) => f.path.endsWith('.js')).text;
  const css = result.outputFiles.find((f) => f.path.endsWith('.css')).text;
  const licenses = await Promise.all(
    ['three', '@fontsource/cinzel', '@fontsource/manrope'].map((p) =>
      readFile('node_modules/' + p + '/LICENSE', 'utf8'),
    ),
  );
  const html = (await readFile('src/index.html', 'utf8'))
    .replace('<!-- styles -->', () => '<style>' + css + '</style>')
    .replace(
      '<!-- script -->',
      () => '<script>' + js.replaceAll(/<\/script/gi, '<\\/script') + '</script>',
    )
    .replace(
      '<!-- credits -->',
      () =>
        '<pre hidden>' +
        licenses.join('\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
        '</pre>',
    );
  await writeFile(resolve(root, 'index.html'), html);
  console.log(
    'Built offline client in dist/index.html (' +
      Buffer.byteLength(html) +
      ' bytes)',
  );
}
await bundle();
if (process.argv.includes('--serve')) {
  createServer(async (req, res) => {
    if (req.url !== '/') {
      res.writeHead(404);
      res.end();
      return;
    }
    try {
      await bundle();
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(await readFile(resolve(root, 'index.html')));
    } catch (e) {
      res.writeHead(500);
      res.end(String(e));
    }
  }).listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173'));
}
