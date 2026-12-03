"""Resume los .jtl de JMeter por escenario y nivel de carga.

Uso: python analizar_jtl.py resultados/carga_10.jtl resultados/carga_50.jtl resultados/carga_100.jtl
Imprime muestras, promedio, desviación estándar, mínimo, máximo, percentil 95,
% de error y peticiones por segundo, y lo guarda en resumen_carga.csv.
"""
import csv
import re
import statistics
import sys
from collections import defaultdict


def percentil(valores, p):
    if not valores:
        return 0
    orden = sorted(valores)
    k = max(0, min(len(orden) - 1, round(p / 100 * len(orden) + 0.5) - 1))
    return orden[k]


def analizar(ruta):
    m = re.search(r"(\d+)", ruta.split("/")[-1].split("\\")[-1])
    usuarios = m.group(1) if m else "?"
    grupos = defaultdict(list)
    with open(ruta, newline="", encoding="utf-8") as f:
        for fila in csv.DictReader(f):
            grupos[fila["label"]].append(fila)
    filas = []
    for etiqueta in sorted(grupos):
        muestras = grupos[etiqueta]
        tiempos = [int(x["elapsed"]) for x in muestras]
        errores = sum(1 for x in muestras if x["success"].lower() != "true")
        inicio = min(int(x["timeStamp"]) for x in muestras)
        fin = max(int(x["timeStamp"]) + int(x["elapsed"]) for x in muestras)
        segundos = max((fin - inicio) / 1000, 0.001)
        filas.append({
            "usuarios": usuarios,
            "escenario": etiqueta,
            "muestras": len(muestras),
            "promedio_ms": round(statistics.mean(tiempos), 1),
            "desv_estandar_ms": round(statistics.pstdev(tiempos), 1),
            "min_ms": min(tiempos),
            "max_ms": max(tiempos),
            "p95_ms": percentil(tiempos, 95),
            "error_pct": round(100 * errores / len(muestras), 2),
            "peticiones_seg": round(len(muestras) / segundos, 2),
        })
    return filas


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    todas = []
    for ruta in sys.argv[1:]:
        todas.extend(analizar(ruta))
    columnas = list(todas[0].keys())
    print(" | ".join(columnas))
    for f in todas:
        print(" | ".join(str(f[c]) for c in columnas))
    with open("resumen_carga.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=columnas)
        w.writeheader()
        w.writerows(todas)
    print("\nGuardado en resumen_carga.csv")


if __name__ == "__main__":
    main()
