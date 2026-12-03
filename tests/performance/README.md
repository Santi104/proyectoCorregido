# Prueba de carga incremental del inicio de sesión (JMeter)

Esta carpeta tiene la prueba no funcional del proyecto. Nos enfocamos en **una sola operación, el inicio de sesión** (`POST /api/auth/login`), porque es la más pesada de la API: cada login verifica la contraseña con bcrypt. Vamos subiendo la cantidad de usuarios concurrentes para encontrar el límite.

Cada usuario virtual inicia sesión 10 veces con admin@demo.com. Los usuarios arrancan escalonados en 10 segundos. Una petición cuenta como error si la API no responde 200.

## Iteraciones y resultado esperado

| Caso | Usuarios | Peticiones | Resultado esperado |
|---|---|---|---|
| CNF-01 | 10 (carga normal) | 100 | Promedio ≤ 1 s y 0 % de error |
| CNF-02 | 50 (carga alta) | 500 | Promedio ≤ 1 s y ≤ 1 % de error |
| CNF-03 | 100 (estrés) | 1.000 | Promedio > 1 s: aquí esperamos que empiece a degradarse |
| CNF-04 | 300 (límite) | 3.000 | Degradación clara, con errores o tiempos de varios segundos |

## 1. Instalar (una sola vez)

1. **Java 17 o superior.** Verifíquelo con `java -version`. Si no lo tiene: https://adoptium.net
2. **JMeter 5.6.3.** Descargue el `.zip` de https://jmeter.apache.org/download_jmeter.cgi y descomprímalo, por ejemplo en `C:\apache-jmeter-5.6.3`.
3. **Node.js 20** (el mismo que usa el proyecto).

## 2. Levantar el backend con una base de datos de prueba

**Windows (PowerShell), desde la carpeta `backend`:**

```powershell
npm install
$env:DATABASE_URL="./carga.sqlite3"
npm run migrate
node src/models/seed.js
npm start
```

**macOS / Linux, desde la carpeta `backend`:**

```bash
npm install
export DATABASE_URL=./carga.sqlite3
npm run migrate && node src/models/seed.js && npm start
```

Debe salir `Server running on port 4000`. Deje esa terminal abierta.

## 3. Correr las 4 iteraciones

Abra **otra** terminal en esta carpeta (`tests/performance`):

- **Windows:** revise que la ruta `JMETER` dentro de `correr_carga.bat` coincida con donde descomprimió JMeter y ejecute `correr_carga.bat`.
- **macOS / Linux:** `JMETER=/ruta/a/apache-jmeter-5.6.3/bin/jmeter ./correr_carga.sh`

Tarda unos 5 minutos. Al final quedan en `resultados/`:

- `carga_10.jtl`, `carga_50.jtl`, `carga_100.jtl`, `carga_300.jtl`: los datos crudos.
- `reporte_10/` … `reporte_300/`: el reporte HTML de JMeter (abra `index.html`).

Para el informe tome captura de la tabla **Statistics** de cada `index.html`.

## 4. Resumen

```bash
python analizar_jtl.py resultados/carga_10.jtl resultados/carga_50.jtl resultados/carga_100.jtl resultados/carga_300.jtl
```

Imprime por iteración: muestras, promedio, desviación estándar, mínimo, máximo, percentil 95, % de error y peticiones por segundo. También lo guarda en `resumen_carga.csv`.
