import { readdir, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../',import.meta.url));
const files = (await Promise.all(['src','tests','scripts'].map(async dir => (await readdir(join(root,dir)))
  .filter(name => /\.(ts|m?js)$/.test(name)).map(name => join(root,dir,name))))).flat();
const known = new Set(files.map(file => resolve(file)));
let errors = 0;
for (const file of files) {
  const result = spawnSync(process.execPath,['--check',file],{encoding:'utf8'});
  if (result.status !== 0) { console.error(result.stderr || result.error); errors++; }
  const lines = (await readFile(file,'utf8')).split('\n');
  lines.forEach((line,index)=>{
    const importPath = /^(?:import|export).+?['"](\.[^'"]+\.(?:ts|m?js))['"]\s*;?\s*$/.exec(line)?.[1];
    if (importPath && !known.has(resolve(dirname(file),importPath))) {
      console.error(`${file}:${index+1} отсутствует импорт ${importPath}`); errors++;
    }
    if (/\s+$/.test(line)) { console.error(`${file}:${index+1} лишние пробелы в конце строки`); errors++; }
  });
}
console.log(`${files.length} файлов · ошибок: ${errors}`);
if (errors) process.exitCode = 1;
