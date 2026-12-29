"""Genera src/data.js a partir de los CSV de data/.

Uso:  python tools/build_data.py

Si algo no casa (una respuesta sin situación, un nombre mal escrito…) lo dice y
no toca src/data.js. El formato de cada CSV está explicado en el README.
"""
import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
OUT = ROOT / "src" / "data.js"

RANGOS = ["Becario", "Junior", "Senior", "Responsable", "Director", "CEO"]
TIPOS = {"Profesional", "Pelota", "Mixto", "Neutro", "Borde"}
CLASES = {"", "detalle", "inicio", "seguimiento", "duelo", "alterna", "epilogo",
          "pista", "acusa", "boti"}
# Lo que recuerda el motor por su cuenta: las historias que toca sortear (SORTEO) y el rango alcanzado.
DEL_MOTOR = {"toca_dani", "toca_raquel", "toca_julian", "toca_tarta", "toca_pilar", "toca_nomina",
             "victor_persona", "victor_planta", "samuel_pierde", "samuel_rico", "toca_rosa", "sin_rosa",
             "fue_borde", "fue_pelota", "toca_boti", "toca_leche",
             "silla_marta", "silla_papeles", "silla_ideas"} | {f"soy_{r.lower()}" for r in RANGOS[1:]}
DIAS = {"lunes", "martes", "miércoles", "jueves", "viernes"}

# Reacción que se ve según el ánimo del jefe (columna «Ánimo» de por_jefe.csv).
REACCION = {2: "❤️", 1: "👍", 0: "Visto", -1: "😐", -2: "😬", -3: "😬"}

# Color del avatar de cada personaje. Uno nuevo sin color sale en gris.
COLORES = {
    "Ramírez": "#c0563b", "Laura": "#2f7a6b", "Iker": "#6a7d2b", "Marta": "#8a5aa8",
    "Fernando Aguirre": "#3c4a63", "Sonia": "#d0487a", "Gorka": "#b88a1c", "Beatriz": "#1f6fb2",
    "Maite": "#a34a28", "Patricia": "#4b7fa3", "Borja": "#3f9152", "Repartidor": "#7a5a3a", "Becario nuevo": "#8b8f3a",
    "Mari Tere": "#b0578d", "Charo": "#b4632d", "Toni": "#46708f", "Dani": "#5f8f7a",
    "Raquel": "#a83a5c", "Paco": "#76683a", "Técnico": "#5c6470",
    "Julián": "#356a8a", "Nuria": "#9a5f86", "Victoria": "#5a4fa0", "Candidato": "#3d7f6f",
    "Pilar": "#b03a3a", "Inma": "#4f6d4a", "Elena": "#4a4f6d", "Carmen": "#c07a2a", "Quique": "#8a8f99",
    "Óscar": "#c25a2a", "Rubén": "#2a7fa8", "El de la máquina": "#6b4a35",
    "El grupo": "#5b5fc7", "Andrés": "#7d8a3c", "Nacho": "#3f8f4f", "Víctor": "#5f6f86", "Samuel": "#b8862a",
    "Álex": "#2f6f9f", "Lucía": "#a8487a", "Joserra": "#7a8f2f", "Rosa": "#a05a6a",
    "Don Emilio": "#2b2b38", "Anselmo": "#7f8f8a", "Señor Olmedo": "#94703a", "Kevin": "#3a5fc0", "Irene": "#4d4d5c",
    "Recién llegado": "#8b8f3a", "Boti": "#4c86d9",
}

errores = []


def leer(nombre):
    with open(DATA / nombre, encoding="utf-8-sig", newline="") as f:
        filas = list(csv.DictReader(f))
    for fila in filas:
        if None in fila:
            sys.exit(f"{nombre}: a la fila «{', '.join(list(fila.values())[:2])}» le sobra una coma. "
                     "Un texto con comas va entre comillas.")
    return [{k.strip(): (v or "").strip() for k, v in fila.items()} for fila in filas]


def num(v):
    n = float((v or "0").replace(",", "."))
    return int(n) if n.is_integer() else n


def puntos_segun_animo(merito, peloteo, animo, personaje):
    """Ajusta la puntuación general para que vaya en la dirección del ánimo del jefe."""
    if animo == 0:
        return 0, 0
    if animo > 0:
        m, p = max(merito, 0), max(peloteo, 0)
        return (m, p) if m * personaje["xm"] + p * personaje["xp"] > 0 else (1, p)
    m, p = min(merito, 0), min(peloteo, 0)
    return min(m, -2 if animo <= -2 else -1), p


def main():
    personajes = {}
    for p in leer("personajes.csv"):
        personajes[p["Personaje"]] = {
            "rol": p["Rol"], "xm": num(p["x Mérito"]), "xp": num(p["x Peloteo"]),
            "color": COLORES.get(p["Personaje"], "#6b6b80"), "reacciona": p["Reacciona"] != "no",
            "dePaso": p["De paso"] == "sí",
            "grupo": p["Grupo"] == "sí",
            # Cómo sale hasta que se recuerda algo (Rosa, hasta que le preguntas el nombre)
            "alias": dict(zip(("si", "nombre"), p["Sin nombre"].split(": ", 1))) if p["Sin nombre"] else None,
            # Cómo pasa a salir después: «recuerdo: cargo nuevo», y con « | » el nombre nuevo (el becario nuevo, Unai)
            "luego": dict(zip(("si", "rol", "nombre"), re.split(r": | \| ", p["Luego"], maxsplit=2))) if p["Luego"] else None,
        }

    respuestas = leer("respuestas.csv")
    recuerdos = {f for r in respuestas for f in r["Recuerda"].split()}

    for n, p in personajes.items():
        for x in (p["luego"], p["alias"]):
            if x and x["si"] not in recuerdos:
                errores.append(f"{n}: ninguna respuesta recuerda '{x['si']}'")

    # El caso del yogur: quién puede ser y qué pistas deja. El motor recuerda caso_… y es_… del culpable.
    sospechosos = [{"id": s["ID"], "nombre": s["Sospechoso"], "pistas": s["Pistas"].split(), "ficha": s["Ficha"], "peso": int(s["Peso"])}
                   for s in leer("sospechosos.csv")]
    del_caso = {f"es_{s['id']}" for s in sospechosos} | {f"caso_{p}" for s in sospechosos for p in s["pistas"]}

    situaciones = {}
    for s in leer("situaciones.csv"):
        i = s["ID"]
        if i in situaciones:
            errores.append(f"{i}: ID repetido")
        if s["Rango"] not in RANGOS:
            errores.append(f"{i}: rango desconocido '{s['Rango']}'")
            continue
        if s["Clase"] not in CLASES:
            errores.append(f"{i}: clase desconocida '{s['Clase']}'")
        if s["Quién escribe"] != "Cualquiera" and s["Quién escribe"] not in personajes:
            errores.append(f"{i}: personaje desconocido '{s['Quién escribe']}'")
        for c in s["Si"].split():
            if c not in DIAS | DEL_MOTOR | del_caso and c.lstrip("!") not in recuerdos:
                errores.append(f"{i}: ninguna respuesta recuerda '{c}'")
        variantes = [s[f"Variante {n}"] for n in (1, 2, 3)]
        if not all(variantes):
            errores.append(f"{i}: faltan variantes")
        situaciones[i] = {
            "id": i, "rango": RANGOS.index(s["Rango"]), "quien": s["Quién escribe"], "clase": s["Clase"],
            "si": s["Si"].split(), "unaVez": s["Una vez"] == "sí", "variantes": variantes, "respuestas": [],
        }
        if s["Clase"] == "pista":
            situaciones[i]["tema"] = s["Tema"]  # es lo que se lee en el apartado del caso

    por_clave = {}
    for r in respuestas:
        donde = f"{r['Situación']} · {r['Respuesta']}"
        if r["Situación"] not in situaciones:
            errores.append(f"Respuesta de una situación que no existe: {donde}")
            continue
        if r["Tipo"] not in TIPOS:
            errores.append(f"{donde}: tipo desconocido '{r['Tipo']}'")
        lleva = None
        if r["Lleva a"]:
            # «G21@1», o «recuerdo?G30@1:G21@1»: la primera si lo recuerda y, si no, la segunda.
            m = re.fullmatch(r"(?:(\w+)\?(\w+)(?:@(\d+))?:)?(\w+)(?:@(\d+))?", r["Lleva a"])
            if not m or any(situaciones.get(i, {}).get("clase") != "seguimiento" for i in (m[2] or m[4], m[4])):
                errores.append(f"{donde}: 'Lleva a' tiene que ser una situación de clase seguimiento")
            else:
                lleva = {"id": m[4], "dias": int(m[5] or 0)}
                if m[1]:
                    lleva |= {"si": m[1], "otra": {"id": m[2], "dias": int(m[3] or 0)}}
                    if m[1] not in recuerdos | DEL_MOTOR | del_caso:
                        errores.append(f"{donde}: ninguna respuesta recuerda '{m[1]}'")
        nueva = {
            "texto": r["Respuesta"], "tipo": r["Tipo"], "m": num(r["Mérito"]), "p": num(r["Peloteo"]),
            "reaccion": r["Reacción"], "replica": r["Réplica"], "lleva": lleva,
            "recuerda": r["Recuerda"].split(), "aviso": r["Aviso"] == "sí", "quita": r["Aviso"] == "quita", "final": r["Final"], "siempre": r["Siempre"] == "sí",
            "soloSi": r["Solo si"], "jefes": {},
        }
        if r["Solo si"] and r["Solo si"] not in recuerdos:
            errores.append(f"{donde}: ninguna respuesta recuerda '{r['Solo si']}'")
        if (r["Situación"], r["Respuesta"]) in por_clave:
            errores.append(f"{donde}: respuesta repetida")
        por_clave[r["Situación"], r["Respuesta"]] = nueva
        situaciones[r["Situación"]]["respuestas"].append(nueva)

    # En el chat de grupo, cada trozo separado por « // » empieza por quien habla.
    for i, s in situaciones.items():
        if personajes.get(s["quien"], {}).get("grupo"):
            for trozo in [x for t in s["variantes"] + [r["replica"] for r in s["respuestas"]] for x in t.split(" // ")]:
                m = re.match(r"(\S+): ", trozo)
                if m and m[1] not in personajes:
                    errores.append(f"{i}: en el grupo habla alguien que no existe, '{m[1]}'")

    jefes = []
    for r in leer("por_jefe.csv"):
        donde = f"por_jefe.csv, {r['Situación']} · {r['Respuesta']} · {r['Jefe']}"
        base = por_clave.get((r["Situación"], r["Respuesta"]))
        if not base or r["Jefe"] not in personajes:
            errores.append(f"{donde}: no casa con ninguna respuesta o personaje")
            continue
        animo = int(r["Ánimo"])
        if animo not in REACCION:
            errores.append(f"{donde}: el ánimo va de -3 a 2")
            continue
        m, p = puntos_segun_animo(base["m"], base["p"], animo, personajes[r["Jefe"]])
        base["jefes"][r["Jefe"]] = {"m": m, "p": p, "reaccion": REACCION[animo],
                                    "replica": r["Réplica"], "aviso": animo == -3}
        if r["Dice"]:
            base["jefes"][r["Jefe"]]["texto"] = r["Dice"]  # con él, la respuesta se dice de otra manera
        if r["Jefe"] not in jefes:
            jefes.append(r["Jefe"])

    # Quien no habla como los demás en las situaciones de «Cualquiera» (don Fernando, de usted).
    for v in leer("versiones.csv"):
        s = situaciones.get(v["Situación"])
        textos = [v[f"Variante {n}"] for n in (1, 2, 3)]
        if not s or s["quien"] != "Cualquiera" or v["Jefe"] not in jefes or not all(textos):
            errores.append(f"versiones.csv, {v['Situación']} · {v['Jefe']}: no casa con una situación de «Cualquiera» o faltan variantes")
            continue
        s.setdefault("versiones", {})[v["Jefe"]] = textos

    destinos = {x["id"] for r in por_clave.values() if r["lleva"] for x in (r["lleva"], r["lleva"].get("otra", r["lleva"]))}
    for i, s in situaciones.items():
        if len([r for r in s["respuestas"] if not r["soloSi"]]) < 4:
            errores.append(f"{i}: tiene menos de 4 respuestas")
        if s["clase"] == "seguimiento" and i not in destinos:
            errores.append(f"{i}: es un seguimiento y ninguna respuesta lleva a él")
        if s["quien"] == "Cualquiera":
            for r in s["respuestas"]:
                faltan = [j for j in jefes if j not in r["jefes"]]
                if faltan:
                    errores.append(f"{i} · {r['texto']}: falta en por_jefe.csv {', '.join(faltan)}")

    # 😮 es una sorpresa para bien y 😬, una metedura de pata: que no digan lo contrario que los puntos.
    for i, s in situaciones.items():
        for r in s["respuestas"]:
            for q in jefes if s["quien"] == "Cualquiera" else [s["quien"]]:
                if q not in personajes:
                    continue
                v = r | r["jefes"].get(q, {})
                puntos = [v["m"] * personajes[q]["xm"], v["p"] * personajes[q]["xp"]]
                if r["tipo"] == "Borde" and (q == "Marta" or personajes[q]["grupo"]):
                    puntos = [n * 2 if n < 0 else n for n in puntos]  # como en motor.js, valora()
                total = round(sum(puntos), 6)
                if (v["reaccion"] == "😮" and total < 0) or (v["reaccion"] == "😬" and total >= 0):
                    errores.append(f"{i} · {r['texto']} · {q}: {v['reaccion']} no casa con sus puntos ({total})")

    # Cada pista necesita su situación, y cada sospechoso, su respuesta en la acusación.
    con_pista = {c for s in situaciones.values() if s["clase"] == "pista" for c in s["si"]}
    acusables = {r["lleva"].get("si") for s in situaciones.values() if s["clase"] == "acusa" for r in s["respuestas"] if r["lleva"]}
    for s in sospechosos:
        for p in s["pistas"]:
            if f"caso_{p}" not in con_pista:
                errores.append(f"sospechosos.csv, {s['nombre']}: ninguna situación da la pista '{p}'")
        if f"es_{s['id']}" not in acusables:
            errores.append(f"sospechosos.csv, {s['nombre']}: no se le puede acusar")
        if s["ficha"] and s["nombre"] not in personajes:
            errores.append(f"sospechosos.csv: personaje desconocido '{s['nombre']}'")

    duelos = []
    for d in leer("duelos.csv"):
        rondas = [i for i, s in situaciones.items() if s["clase"] == "duelo" and s["quien"] == d["Jefe"]]
        if len(rondas) < int(d["Aciertos"]) or d["Para"] not in RANGOS:
            errores.append(f"duelos.csv, {d['Jefe']}: faltan rondas o el rango está mal")
            continue
        # Duelo con barra: empieza en «Barra» y baja en cada ronda lo que diga «Cae».
        barra, cae = num(d["Barra"]), [num(n) for n in d["Cae"].split()]
        if bool(barra) != bool(cae) or (cae and len(cae) != len(rondas)):
            errores.append(f"duelos.csv, {d['Jefe']}: «Cae» necesita un número por ronda ({len(rondas)})")
        if not d["Cuándo"] or ((d["Palabras"] or d["Peloteos"]) and not d["Repetida"]):
            errores.append(f"duelos.csv, {d['Jefe']}: falta «Cuándo» o «Repetida»")
        # Rondas distintas si se recuerda algo: «gafas_puestas:DY» usa DY2 en vez de la segunda, y así.
        si, _, pre = d["Alterna"].partition(":")
        alterna = {"si": si, "rondas": [f"{pre}{n}" if situaciones.get(f"{pre}{n}", {}).get("clase") == "alterna" else None
                                        for n in range(1, len(rondas) + 1)]} if si else None
        if si and (si not in recuerdos or not any(alterna["rondas"])):
            errores.append(f"duelos.csv, {d['Jefe']}: «Alterna» no casa con ningún recuerdo o situación")
        duelos.append({"alterna": alterna, "reinicia": int(d["Reinicia"] or 0), "barra": barra, "cae": cae, "palabras": d["Palabras"].split(), "repetida": d["Repetida"],
                       "jefe": d["Jefe"], "para": RANGOS.index(d["Para"]), "segundos": int(d["Segundos"] or 0),
                       "aciertos": int(d["Aciertos"]), "entrada": d["Entrada"], "victoria": d["Victoria"],
                       "derrota": d["Derrota"], "bien": d.get("Bien", ""), "mal": d.get("Mal", ""), "rondas": rondas,
                       "peloteos": int(d["Peloteos"] or 0), "cuando": d["Cuándo"], "pista": d["Pista"]})

    finales = {f["ID"]: {"clase": f["Clase"], "jefe": f["Jefe"], "titulo": f["Título"], "texto": f["Texto"]}
               for f in leer("finales.csv")}
    for r in por_clave.values():
        if r["final"] and r["final"] not in finales:
            errores.append(f"{r['texto']}: final desconocido '{r['final']}'")

    if not any(s["clase"] == "epilogo" and not s["si"] for s in situaciones.values()):
        errores.append("Falta un último mensaje (epilogo) sin condiciones, para cuando no se cumple ninguna")

    # Lo que se cuenta de ti al acabar. El orden de las filas es la preferencia.
    memoria = [{"si": f["Recuerdo"], "texto": f["Texto"]} for f in leer("memoria.csv")]
    for f in memoria:
        if f["si"] not in recuerdos:
            errores.append(f"memoria.csv: ninguna respuesta recuerda '{f['si']}'")

    avisos = {"respuesta": [], "dia": [], "duelo": [], "marta": []}
    for a in leer("avisos.csv"):
        if a["Motivo"] not in avisos:
            errores.append(f"avisos.csv: motivo desconocido '{a['Motivo']}'")
        else:
            avisos[a["Motivo"]].append(a["Texto"])
    if not all(avisos.values()):
        errores.append("avisos.csv: falta algún motivo")

    if errores:
        print("No se ha generado nada. Hay que corregir:")
        for e in errores:
            print(" -", e)
        sys.exit(1)

    datos = {"rangos": RANGOS, "personajes": personajes, "jefes": jefes, "situaciones": situaciones,
             "duelos": duelos, "sospechosos": sospechosos, "avisos": avisos, "finales": finales, "memoria": memoria}
    js = "// Generado por tools/build_data.py a partir de data/*.csv. No editar a mano.\n"
    js += f"const DATOS={json.dumps(datos, ensure_ascii=False, separators=(',', ':'))};\n"
    js += "if(typeof module!==\"undefined\")module.exports=DATOS;\n"
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(js)
    print(f"OK: {len(personajes)} personajes, {len(situaciones)} situaciones, {len(por_clave)} respuestas, "
          f"{len(duelos)} duelos, {len(finales)} finales -> {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
