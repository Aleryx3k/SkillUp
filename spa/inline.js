import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const docsDir = path.resolve(__dirname, '../docs');
const indexPath = path.join(docsDir, 'index.html');
const assetsDir = path.join(docsDir, 'assets');

if (fs.existsSync(indexPath) && fs.existsSync(assetsDir)) {
  let html = fs.readFileSync(indexPath, 'utf-8');
  const files = fs.readdirSync(assetsDir);
  const cssFile = files.find(f => f.endsWith('.css'));
  const jsFile = files.find(f => f.endsWith('.js'));

  if (cssFile) {
    const cssContent = fs.readFileSync(path.join(assetsDir, cssFile), 'utf-8');
    html = html.replace(new RegExp(`<link rel="stylesheet"[^>]*href="\\.?/?assets/${cssFile}"[^>]*>`, 'g'), () => `<style>\n${cssContent}\n</style>`);
  }
  if (jsFile) {
    const jsContent = fs.readFileSync(path.join(assetsDir, jsFile), 'utf-8');
    html = html.replace(new RegExp(`<script type="module"[^>]*src="\\.?/?assets/${jsFile}"[^>]*></script>`, 'g'), () => `<script type="module">\n${jsContent}\n</script>`);
  }
  fs.writeFileSync(indexPath, html, 'utf-8');
  console.log('✓ Successfully inlined docs/index.html safely using functional replacer!');
}
