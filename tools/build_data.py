"""Genera src/data.js a partir de los CSV de data/.

Uso:  python tools/build_data.py

Los CSV son las pestañas del banco de frases (la hoja de Claude) descargadas
como CSV. Mantén los mismos nombres de archivo y de columnas.
"""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
OUT = ROOT / "src" / "data.js"

# Color del avatar de cada personaje. Uno nuevo sin color sale en gris.
COLORES = {
    "Ramírez": "#c0563b", "Laura": "#2f7a6b", "Iker": "#6a7d2b", "Marta": "#8a5aa8",
    "Fernando Aguirre": "#3c4a63", "Sonia": "#d0487a", "Gorka": "#b88a1c", "Beatriz": "#1f6fb2",
}


def leer(nombre):
    with open(DATA / nombre, encoding="utf-8-sig", newline="") as f:
        return [{k.strip(): (v or "").strip() for k, v in fila.items()} for fila in csv.DictReader(f)]


def num(v):
    v = (v or "0").replace(",", ".")
    n = float(v)
    return int(n) if n.is_integer() else n


def main():
    personajes = {}
    for p in leer("personajes.csv"):
        personajes[p["Personaje"]] = [p["Rol"], num(p["x Mérito"]), num(p["x Peloteo"]),
                                      COLORES.get(p["Personaje"], "#6b6b80")]

    situaciones = []
    for s in leer("situaciones.csv"):
        fila = [s["ID"], s["Rango"], s["Quién escribe"], s["Variante 1"], s["Variante 2"], s["Variante 3"]]
        if s["Tema"].lower().startswith("(seguimiento)"):
            fila.append(1)
        situaciones.append(fila)

    respuestas = [[r["Situación"], r["Respuesta"], r["Tipo"], num(r["Mérito"]), num(r["Peloteo"]),
                   r["Reacción"], r["Réplica"], r["Lleva a"]] for r in leer("respuestas.csv")]

    replicas = leer("replicas_por_jefe.csv")
    jefes = [c for c in replicas[0].keys() if c not in ("Situación", "Respuesta")] if replicas else []
    rj = {f'{r["Situación"]}|{r["Respuesta"]}': [r[j] for j in jefes] for r in replicas}

    # Comprobaciones básicas para pillar errores al editar la hoja
    ids = {s[0] for s in situaciones}
    avisos = []
    for r in respuestas:
        if r[0] not in ids:
            avisos.append(f"Respuesta de una situación que no existe: {r[0]} · {r[1]}")
        if r[7] and r[7] not in ids:
            avisos.append(f"'Lleva a' apunta a una situación que no existe: {r[7]}")
    for s in situaciones:
        if s[2] != "Cualquiera" and s[2] not in personajes:
            avisos.append(f"{s[0]}: personaje desconocido '{s[2]}'")
        if sum(1 for r in respuestas if r[0] == s[0]) < 4:
            avisos.append(f"{s[0]}: tiene menos de 4 respuestas")
    for j in jefes:
        if j not in personajes:
            avisos.append(f"Réplicas por jefe: columna '{j}' no está en personajes.csv")

    js = "// Generado por tools/build_data.py a partir de data/*.csv. No editar a mano.\n"
    js += f"const P={json.dumps(personajes, ensure_ascii=False)};\n"
    js += f"const JEFES={json.dumps(jefes, ensure_ascii=False)};\n"
    js += f"const S={json.dumps(situaciones, ensure_ascii=False)};\n"
    js += f"const R={json.dumps(respuestas, ensure_ascii=False)};\n"
    js += f"const RJ={json.dumps(rj, ensure_ascii=False)};\n"
    OUT.write_text(js, encoding="utf-8")

    print(f"OK: {len(personajes)} personajes, {len(situaciones)} situaciones, "
          f"{len(respuestas)} respuestas, {len(rj)} réplicas por jefe -> {OUT.relative_to(ROOT)}")
    for a in avisos:
        print("AVISO:", a)


if __name__ == "__main__":
    main()
