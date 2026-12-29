// Dibuja los originales del icono y la pantalla de arranque (un globo de chat con «escribiendo…» y corbata) en
// ../assets/, de donde `npx -p @capacitor/assets@4.0.0 capacitor-assets generate --android` saca todos los tamaños.
// Uso: node iconos/dibujar.mjs  (necesita Chrome; ruta en CHROME o la de Windows por defecto)
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const salida = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FONDO = '#5B5FC7';
mkdirSync(salida, { recursive: true });

const DIBUJO = `
  <path d="M22 8h56a14 14 0 0 1 14 14v26a14 14 0 0 1-14 14H36L20 75V62A14 14 0 0 1 8 48V22A14 14 0 0 1 22 8z" fill="#fff"/>
  <g fill="${FONDO}"><circle cx="31" cy="35" r="5.5"/><circle cx="50" cy="35" r="5.5"/><circle cx="69" cy="35" r="5.5"/></g>
  <path d="M43 57h14l-3 8 6 19-10 11-10-11 6-19z" fill="#D0487A" stroke="${FONDO}" stroke-width="3" stroke-linejoin="round"/>`;

// lado: tamaño de la imagen; parte: qué parte ocupa el dibujo; fondo: color o null (transparente).
function dibujar(nombre, lado, parte, fondo) {
  const d = Math.round(lado * parte);
  const f = join(tmpdir(), `yb-${nombre}.html`);
  writeFileSync(f, `<body style="margin:0;width:${lado}px;height:${lado}px;overflow:hidden;display:grid;place-items:center;background:${fondo || 'transparent'}">
    ${parte ? `<svg width="${d}" height="${d}" viewBox="0 0 100 100">${DIBUJO}</svg>` : ''}</body>`);
  execFileSync(chrome, ['--headless', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000',
    `--window-size=${lado},${lado}`, `--screenshot=${join(salida, nombre)}`, pathToFileURL(f).href], { stdio: 'ignore' });
  rmSync(f);
  console.log(`assets/${nombre}`);
}

dibujar('icon-only.png', 1024, 0.68, FONDO);        // icono clásico (móviles antiguos) y el de Play
dibujar('icon-foreground.png', 1024, 0.60, null);   // capa delantera del icono adaptable: cabe en la zona segura
dibujar('icon-background.png', 1024, 0, FONDO);     // capa trasera: sólo el fondo
dibujar('splash.png', 2732, 0.16, FONDO);           // pantalla de arranque
dibujar('splash-dark.png', 2732, 0.16, FONDO);
