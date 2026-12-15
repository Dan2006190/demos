import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const outputSrc = join(dist, 'src');
await mkdir(outputSrc, { recursive: true });
await cp(join(root, 'public'), dist, { recursive: true });
for (const name of await readdir(join(root,'src'))) {
  const extension = extname(name);
  if (!['.js','.ts','.css'].includes(extension)) continue;
  const source = await readFile(join(root,'src',name),'utf8');
  let output = extension === '.ts' ? stripTypeScriptTypes(source, { mode: 'strip' }) : source;
  output = output.replace(/(['"])(\.\/[^'"]+)\.ts\1/g, '$1$2.js$1');
  if (name === 'main.js') output = output.replace(/^import '\.\/styles\.css';\r?\n/m, '');
  await writeFile(join(outputSrc,name.replace(/\.ts$/,'.js')),output);
}
const index = await readFile(join(root, 'index.html'), 'utf8');
await writeFile(join(dist,'index.html'),index.replace('</head>','  <link rel="stylesheet" href="/src/styles.css">\n</head>'));
console.log('Production build: dist');
