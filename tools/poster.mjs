// La imagen de respaldo de la portada: una toma de la misma escena 3D. Uso: npm run build && node tools/poster.mjs && npm run marca
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { servir } from '../tests/apoyo.mjs';

const sitio = await servir(), chrome = await chromium.launch({ channel: 'chrome' });
try {
  const p = await chrome.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await p.goto(sitio.url + '/', { waitUntil: 'networkidle' });
  await p.waitForSelector('.pozo--vivo', { timeout: 20000 });
  await p.addStyleTag({ content: '.capas, .barra, .flota, .sarta, .bienvenida, dialog { display: none !important }' });
  await p.waitForTimeout(600);
  const toma = await p.locator('.pozo').screenshot();
  await sharp(toma).webp({ quality: 84 }).toFile('public/img/pozo.webp');
  console.log('public/img/pozo.webp');
} finally {
  await chrome.close();
  await sitio.cerrar();
}
