import { cp, mkdir, rm } from 'node:fs/promises';

const files = ['index.html', 'styles.css', 'app.js', 'scheduler.js', 'backup.js', 'i18n.js'];

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });

for (const file of files) {
  await cp(file, `dist/${file}`);
}

console.log(`Built ${files.length} frontend files into dist/`);
