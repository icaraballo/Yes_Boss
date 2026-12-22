# Juego de Teams (nombre provisional)

Juego de oficina tipo chat de Teams: los jefes te escriben y eliges entre 4 respuestas para ascender de becario a CEO. Equilibra **mérito** y **peloteo** (barras ocultas) y aprende qué le gusta a cada jefe.

## Jugar

Abre `index.html` en el navegador. No necesita servidor ni instalar nada.

## Estructura

```
index.html              Página del juego (estilos y maquetación)
src/game.js             Lógica: escalera, puntuación, ramas, fin de día
src/data.js             GENERADO a partir de data/*.csv (no editar a mano)
data/*.csv              Banco de frases: situaciones, respuestas, personajes, réplicas por jefe
tools/build_data.py     Convierte los CSV en src/data.js y avisa de errores
tareas/                 Documentos de diseño y pendientes
```

## Editar las frases

1. Edita la hoja del banco de frases (o los CSV de `data/` directamente).
2. Si editas la hoja, descarga cada pestaña como CSV y guárdala en `data/` con el mismo nombre:
   `situaciones.csv`, `respuestas.csv`, `personajes.csv`, `replicas_por_jefe.csv`.
3. Ejecuta `python tools/build_data.py`. Te avisa si falta algo (una respuesta sin situación, un "Lleva a" roto, una situación con menos de 4 respuestas…).
4. Recarga `index.html`.
