// Copia el juego (la carpeta de arriba) a www/, que es lo que Capacitor mete en la app.
// La web es el original: aquí no se edita nada. Dos cosas cambian solo en la copia: las letras van dentro
// (la web las pide a Google) y se añade app.js, con el botón «atrás» y «Compartir» de Android.
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const web = join(aqui, '..');
const destino = join(aqui, 'www');
const para = (texto) => { console.error(texto); process.exit(1); };

const original = readFileSync(join(web, 'index.html'), 'utf8');
const LETRAS = /<link[^>]+https:\/\/fonts\.(googleapis|gstatic)\.com[^>]*>\s*/g;
if (!original.match(LETRAS)) para('No encuentro las letras de Google en index.html: ¿ha cambiado cómo se cargan?');
const html = original.replace(LETRAS, '')
  .replace('</title>', '</title>\n<link rel="stylesheet" href="letras/letras.css">')
  .replace('<script src="src/data.js', '<script src="app.js"></script>\n<script src="src/data.js');
if (/<(script|link)[^>]+(src|href)="https?:/.test(html)) para('index.html carga algo de internet: la app no funcionaría sin red.');
if (!html.includes('letras.css') || !html.includes('app.js')) para('No he podido añadir las letras o app.js a index.html.');

rmSync(destino, { recursive: true, force: true });
mkdirSync(join(destino, 'letras'), { recursive: true });
writeFileSync(join(destino, 'index.html'), html);
cpSync(join(web, 'src'), join(destino, 'src'), { recursive: true });
copyFileSync(join(aqui, 'app.js'), join(destino, 'app.js'));

const letras = { Inter: 'inter', 'Inter Tight': 'inter-tight' };
writeFileSync(join(destino, 'letras', 'letras.css'), Object.entries(letras).map(([nombre, paquete]) => {
  const fichero = `${paquete}-latin-wght-normal.woff2`;
  copyFileSync(join(aqui, 'node_modules', '@fontsource-variable', paquete, 'files', fichero), join(destino, 'letras', fichero));
  return `@font-face{font-family:"${nombre}";font-weight:100 900;font-display:block;src:url(${fichero}) format("woff2")}`;
}).join('\n'));

const version = (original.match(/motor\.js\?v=([\d.]+)/) || [])[1] || '?';
const app = (readFileSync(join(aqui, 'android', 'app', 'build.gradle'), 'utf8').match(/versionName "([\d.]+)"/) || [])[1];
if (version !== app) para(`La web va por la v${version} y la app dice v${app}: pon la misma (y sube versionCode) en android/app/build.gradle.`);
console.log(`Copiado Yes, boss? v${version} a www/`);
