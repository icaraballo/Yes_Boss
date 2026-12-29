// Copia el juego (la carpeta de arriba) a www/, que es lo que Capacitor mete en la app.
// La web es el original: aquí no se edita nada. En la copia solo se añade app.js, con el botón «atrás» y
// «Compartir» de Android.
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const web = join(aqui, '..');
const destino = join(aqui, 'www');
const para = (texto) => { console.error(texto); process.exit(1); };

const original = readFileSync(join(web, 'index.html'), 'utf8');
const html = original.replace('<script src="src/data.js', '<script src="app.js"></script>\n<script src="src/data.js');
if (/<(script|link)[^>]+(src|href)="https?:/.test(html)) para('index.html carga algo de internet: la app no funcionaría sin red.');
if (!html.includes('app.js')) para('No he podido añadir app.js a index.html.');

rmSync(destino, { recursive: true, force: true });
mkdirSync(destino);
writeFileSync(join(destino, 'index.html'), html);
copyFileSync(join(web, 'privacidad.html'), join(destino, 'privacidad.html'));
for (const d of ['src', 'letras']) cpSync(join(web, d), join(destino, d), { recursive: true });
copyFileSync(join(aqui, 'app.js'), join(destino, 'app.js'));

const version = (original.match(/motor\.js\?v=([\d.]+)/) || [])[1] || '?';
const pie = (original.match(/class="pie">v([\d.]+)/) || [])[1];
if (pie !== version) para(`El pie de index.html dice v${pie} y los ficheros van por la v${version}: pon la misma.`);
const novedades = readFileSync(join(web, 'src', 'novedades.js'), 'utf8');
const avisa = (novedades.match(/VERSION="([\d.]+)"/) || [])[1], publicada = JSON.parse(readFileSync(join(web, 'version.json'), 'utf8')).version;
if (avisa !== version || publicada !== version) para(`La web va por la v${version}, src/novedades.js dice v${avisa} y version.json, v${publicada}: pon la misma.`);
if (!novedades.includes(`"${version}":[`)) para(`Faltan las novedades de la v${version} en src/novedades.js ([] si no hay nada que contar).`);
const app = (readFileSync(join(aqui, 'android', 'app', 'build.gradle'), 'utf8').match(/versionName "([\d.]+)"/) || [])[1];
if (version !== app) para(`La web va por la v${version} y la app dice v${app}: pon la misma (y sube versionCode) en android/app/build.gradle.`);
console.log(`Copiado Yes, boss? v${version} a www/`);
