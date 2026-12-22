# Juego de Teams — contexto para Claude Code

Juego de navegador (HTML + JS sin dependencias) en fase de prototipo. Objetivo a medio plazo: pasarlo a app Android (Google Play), como el resto de proyectos de Iñigo. Es un proyecto de portfolio.

## Cómo está montado
- `data/*.csv` es la fuente de verdad del contenido. `src/data.js` se genera con `python tools/build_data.py`: no lo edites a mano, edita los CSV y regenera.
- `src/game.js` usa los globales de `data.js`: `P` (personajes: rol, x mérito, x peloteo, color), `JEFES`, `S` (situaciones; un 7.º elemento `1` = solo de seguimiento), `R` (respuestas), `RJ` (réplicas por jefe, clave `ID|texto de respuesta`).
- Diseño y reglas del juego: `tareas/diseno.md`. Lo que falta: `tareas/pendientes.md`.

## Reglas que no hay que romper
- Lo que puntúa cada respuesta nunca se muestra al jugador (solo en "Modo diseñador").
- Feedback siempre indirecto: reacción (emoji / Visto), réplica del personaje, barras sin cifras y etiqueta de fin de día.
- Para ascender hacen falta mérito y peloteo a la vez.
- Situaciones con "Quién escribe" = Cualquiera: el jefe es aleatorio y la réplica sale de `replicas_por_jefe.csv`.

## Forma de trabajar
- Planificación en `tareas/` (se hace commit). Iñigo dirige y decide; Claude implementa.
- Antes de cambiar mecánicas, proponer y esperar el visto bueno.
