# Diseño del juego

## Idea
Un chat tipo Teams del trabajo. Un personaje te escribe una frase y eliges entre 4 respuestas, buenas y malas (de la profesional a la borde, pasando por el peloteo descarado). Nace de las frases hechas del Teams de verdad.

## Progreso: escalera de rangos
- Rangos: Becario → Junior → Senior → Responsable → Director → CEO.
- Cada tramo tiene escalones (5, 6, 7, 8, 9). Arriba de cada tramo hay un **rellano**, que es donde se asciende.
- Por respuesta: si el total (mérito + peloteo, ya multiplicados) es ≥ 3, subes 2; si es > 0, subes 1; si es < 0, bajas 1. Nunca bajas por debajo del rellano del rango actual.

## Puntuación: dos barras ocultas
- **Mérito**: profesionalidad y resultados. **Peloteo**: hacer la pelota, darle la razón al jefe.
- Para ascender en el rellano necesitas las dos por encima del umbral del rango: mérito ≥ 4 + 3·rango y peloteo ≥ 3 + 3·rango (rango 0 = Becario).
- Si te falta una, el juego da una pista sin números ("Trabajas mucho, pero nadie se fija en ti", "Caes bien… pero faltan resultados").
- La sátira: cuanto más alto estás, más peloteo hace falta.

## Personajes
Cada personaje multiplica el mérito y el peloteo a su manera, así que la misma respuesta puntúa distinto según quién te escriba.

| Personaje | Rol | x Mérito | x Peloteo |
|---|---|---|---|
| Ramírez | Jefe clásico | 1 | 1,5 |
| Laura | Jefa eficiente | 1,5 | 0,5 |
| Fernando Aguirre | Director de la vieja escuela | 1 | 1,2 |
| Sonia | Jefa buenrollista (startup) | 0,8 | 1,5 |
| Gorka | Jefe controlador | 1,5 | 0,5 |
| Beatriz | Directora financiera | 1,5 | 0 |
| Iker | Compañero veterano | 1 | −1 |
| Marta | RRHH (las bordes restan el doble) | 1 | 1 |

## Variedad (que no se pueda memorizar)
- Cada situación tiene 3 variantes de texto.
- Cada situación tiene 4-6 respuestas y se muestran 4 mezcladas.
- Situaciones genéricas ("Cualquiera"): jefe aleatorio, con réplica propia por jefe.
- Situaciones propias de cada jefe, con ramas: una respuesta puede llevar a una situación de seguimiento (columna "Lleva a").
- No se repiten las últimas 8 situaciones.

## Feedback
- Reacción a tu mensaje (👍 ❤️ 😂 😮 😐, "Visto" o nada).
- Réplica del personaje.
- Barras sin cifras.
- Fin del día cada 8 mensajes, con etiqueta ("El que siempre dice que sí", "El currante invisible", "Lo tiene todo controlado", "Bajo sospecha"…).
