# Yes, boss?

Juego de humor en forma de chat del trabajo: los jefes te escriben y eliges entre 4 respuestas para ascender de becario a CEO. Equilibra **mérito** y **peloteo** (barras ocultas) y aprende qué le gusta a cada jefe.

## Jugar

Abre `index.html` en el navegador. No necesita servidor ni instalar nada.

## Estructura

```
index.html              Página del juego (estilos y maquetación)
src/motor.js            Las reglas: puntuación, memoria, duelos, avisos y finales (sin pantalla)
src/game.js             La pantalla
src/data.js             GENERADO a partir de data/*.csv (no editar a mano)
data/*.csv              Todo el contenido
tools/build_data.py     Convierte los CSV en src/data.js y avisa de errores
tools/simular.js        Juega miles de partidas para medir el equilibrio
```

## Editar las frases

1. Edita los CSV de `data/`.
2. Ejecuta `python tools/build_data.py`. Si algo no casa, dice qué es y no cambia nada.
3. Recarga `index.html`. Si has tocado puntos, mira el equilibrio con `node tools/simular.js`.

| Archivo | Qué es | Columnas que hay que conocer |
|---|---|---|
| `personajes.csv` | Quién es cada uno | `Reacciona`: «no» si nunca pone emojis (Fernando). `De paso`: «sí» si solo sale en una de cada tres partidas. `Luego`: `recuerdo: cargo nuevo`, si cambia de cargo a mitad (Julián, Dani); con ` \| ` y un nombre, también cambia cómo sale (el becario nuevo, Unai). `Grupo`: «sí» en el chat de grupo; sus textos son `Andrés: Gracias. // Nacho: 🐸`, y lo que no empieza por un nombre sale como aviso del chat. `Sin nombre`: `recuerdo: cómo sale hasta entonces` (Rosa) |
| `situaciones.csv` | Lo que te escriben, en 3 variantes | `Rango`: desde cuál sale. `Clase`: vacía, `detalle` (te cuentan algo de alguien que luego conviene recordar; salen dos seguros por partida), `inicio` (historia que empieza siempre el primer día), `seguimiento` (solo llega desde otra), `duelo`, `alterna` (ronda de duelo que sustituye a otra) `epilogo` (el último mensaje, ya de CEO; sale el que cumpla más condiciones, y uno tiene que ir sin ninguna), `pista` y `acusa` (el caso del yogur; en las pistas, `Tema` es lo que se lee en el panel) o `boti` (después de contestar por ti). En los textos, `{cuando}`, `{a}` y `{borde}` o `{pelota}` citan algo que has contestado de verdad (Irene). `Si`: condiciones, p. ej. `viernes` o `croquetas`; con `!` delante, lo contrario. `Una vez`: «sí» si sale una sola vez por partida |
| `respuestas.csv` | Lo que contestas | `Lleva a`: `G02` (ahora), `G21@1` (al día siguiente) o `recuerdo?AS5@1:AS2@1` (la primera si lo recuerda; si no, la segunda). `Recuerda`: palabra que se queda en la memoria y se usa en `Si`. `Aviso`: «sí» si cuesta un aviso, «quita» si te quita uno. `Final`: acaba la partida con ese final. `Siempre`: «sí» si esa respuesta no puede faltar entre las cuatro. `Solo si`: solo sale si se recuerda eso |
| `por_jefe.csv` | Cómo se toma cada jefe las situaciones de «Cualquiera» | `Ánimo`: 2 encantado, 1 bien, 0 le da igual, -1 mal, -2 fatal, -3 aviso de RRHH. Decide el emoji y hacia dónde puntúa. `Dice`: cómo se dice esa respuesta con ese jefe, si cambia (don Fernando, de usted) |
| `versiones.csv` | Cómo escribe un jefe concreto una situación de «Cualquiera» (don Fernando, de usted) | Las tres variantes sustituyen a las de `situaciones.csv` |
| `duelos.csv` | Los duelos para ascender | `Para`: rango que se gana. `Segundos`: 0 = sin reloj. `Barra` y `Cae`: solo en los duelos con barra (Sonia). Empieza en `Barra` y baja en cada ronda lo que diga `Cae`; cada respuesta la mueve lo que ponga en `Peloteo`. `Palabras` y `Repetida`: palabras que solo valen una vez (Victoria) y lo que contesta si la repites. `Reinicia`: intentos que tienes si un fallo es volver a empezar (don Fernando). `Alterna`: `gafas_puestas:DY`, rondas distintas si se recuerda eso (Don Emilio). `Peloteos`: cuántos halagos sin mérito cuelan antes de contar como fallo; vacío, todos (Gorka y Patricia: 1, y luego contestan lo de `Repetida`). `Cuándo` y `Pista`: lo que pone en la convocatoria; sin pista, no sale (Nuria y Don Emilio) |
| `sospechosos.csv` | El caso del yogur: quién puede ser | `Pistas`: las cuatro que deja si es culpable. `Ficha`: lo que se lee en el panel; sin ficha es alguien inesperado. `Peso`: cuántas papeletas tiene |
| `avisos.csv` | Lo que escribe Marta al dar un aviso | `{jefe}` se cambia por el nombre. Motivo `marta`: cuando el aviso es por algo que le has dicho a ella |
| `finales.csv` | Finales, cartas de despido y codas (la frase que añade el último mensaje) | `Jefe`: si lo tiene, es la carta de ese jefe |
| `memoria.csv` | «Lo que se cuenta de ti», en la carta del final | `Recuerdo`: el de la columna `Recuerda` de las respuestas. Salen las dos primeras filas que se cumplan |
