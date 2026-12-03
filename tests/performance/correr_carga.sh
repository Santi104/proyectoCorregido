#!/usr/bin/env bash
# Corre la prueba de carga con 10, 50, 100 y 300 usuarios.
# Uso: JMETER=/ruta/a/apache-jmeter-5.6.3/bin/jmeter ./correr_carga.sh
set -e
JMETER="${JMETER:-jmeter}"
cd "$(dirname "$0")"
mkdir -p resultados
for U in 10 50 100 300; do
  echo "==== Carga con $U usuarios ===="
  rm -rf "resultados/carga_$U.jtl" "resultados/reporte_$U"
  "$JMETER" -n -t saludguard_carga.jmx -Jusuarios=$U -l "resultados/carga_$U.jtl" -e -o "resultados/reporte_$U"
done
echo "Listo. Revise la carpeta resultados."
