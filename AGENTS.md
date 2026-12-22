# AGENTS.md — Yes, boss?

## Contexto y reglas
1. Lee las reglas globales en `../Vault_Proyectos/AGENTS.md`.
2. Lee la documentación, arquitectura y estado del proyecto en `../Vault_Proyectos/Yes_Boss/` antes de empezar cualquier tarea.
3. El contenido se edita en `data/*.csv` y se regenera con `python tools/build_data.py`. `src/data.js` no se edita a mano.

## Flujo de trabajo con Git
1. Al retomar una sesión ya existente, ejecuta `git pull` tanto en este repositorio como en `../Vault_Proyectos` antes de editar nada.
2. Si implementas cambios relevantes de arquitectura, decisiones o avances, actualiza la documentación correspondiente en `../Vault_Proyectos/Yes_Boss/`.
3. Al finalizar, resume los cambios realizados en los repositorios modificados y pide confirmación antes de hacer `commit` y `push` (nunca hagas `push` sin confirmación explícita).
