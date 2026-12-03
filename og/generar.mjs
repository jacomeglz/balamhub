// Genera las imágenes para compartir (og:image, 1200×630) en public/og/.
// Uso: node og/generar.mjs   (requiere Playwright instalado aparte; no es dependencia del sitio)
import { createRequire } from 'node:module';
import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

// require() para que también encuentre un Playwright instalado de forma global (NODE_PATH).
const { chromium } = createRequire(import.meta.url)('playwright');
const aqui = dirname(fileURLToPath(import.meta.url));
const salida = join(aqui, '..', 'public', 'og');
const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 } });
for (const archivo of readdirSync(aqui).filter((f) => f.endsWith('.html'))) {
  await pagina.goto(pathToFileURL(join(aqui, archivo)).href, { waitUntil: 'networkidle' });
  await pagina.evaluate(() => document.fonts.ready);
  const png = join(salida, archivo.replace(/\.html$/, '.png'));
  await pagina.screenshot({ path: png });
  console.log('✓', png);
}
await navegador.close();
