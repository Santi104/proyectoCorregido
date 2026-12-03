// Ejecutor de las pruebas funcionales (TestCafé).
// E2E_SET = regresion (por defecto) | defectos | todos
//   regresion: los casos que deben pasar siempre (bloquea el pipeline si alguno falla)
//   defectos:  los casos que documentan defectos abiertos (meta.defecto = BUG-xx)
// CHROME_PATH = ruta de Chrome (opcional; si no, se busca en las rutas normales)
// E2E_BROWSER = alias de navegador de TestCafé (opcional; si se da, TestCafé lo abre por su cuenta)
// E2E_TIMEOUT = tiempo máximo de toda la ejecución en ms (opcional)
// E2E_SRC = correr solo un archivo de pruebas (opcional)
const net = require("net");
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { spawn, spawnSync } = require("child_process");
const createTestCafe = require("testcafe");

const SET = process.env.E2E_SET || "regresion";
const PORT = 4173;
const RAIZ = path.join(__dirname, "..", "..");
const OUT = path.join(RAIZ, "reports", "e2e");
const WIN = process.platform === "win32";

const procesos = [];
function matar(proc) {
  if (!proc || proc.exitCode !== null) return;
  // En Windows hay que cerrar el árbol de procesos completo
  if (WIN) spawnSync("taskkill", ["/PID", String(proc.pid), "/T", "/F"], { stdio: "ignore" });
  else proc.kill();
}
const cerrarTodo = () => procesos.forEach(matar);
process.on("exit", cerrarTodo);
process.on("SIGINT", () => process.exit(130));

function puertoLibre(port) {
  return new Promise((resolve) => {
    const s = net.createServer().once("error", () => resolve(false)).once("listening", () => s.close(() => resolve(true)));
    s.listen(port);
  });
}

function esperarApp(url, intentos = 60) {
  return new Promise((resolve, reject) => {
    const probar = (n) => {
      http.get(url, (res) => { res.resume(); resolve(); })
        .on("error", () => (n <= 0 ? reject(new Error(`La app no respondió en ${url}`)) : setTimeout(() => probar(n - 1), 500)));
    };
    probar(intentos);
  });
}

// Levantamos nosotros el servidor de la app (y no TestCafé) para poder cerrarlo siempre al final.
function levantarApp() {
  const vite = path.join(RAIZ, "node_modules", "vite", "bin", "vite.js");
  const app = spawn(process.execPath, [vite, "preview", "--port", String(PORT), "--strictPort"], { cwd: RAIZ, stdio: "ignore" });
  procesos.push(app);
  return app;
}

function buscarChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidatos = WIN
    ? [
        path.join(process.env.PROGRAMFILES || "C:\\Program Files", "Google", "Chrome", "Application", "chrome.exe"),
        path.join(process.env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)", "Google", "Chrome", "Application", "chrome.exe"),
        path.join(process.env.LOCALAPPDATA || "", "Google", "Chrome", "Application", "chrome.exe"),
      ]
    : process.platform === "darwin"
      ? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
      : ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
  const encontrado = candidatos.find((c) => c && fs.existsSync(c));
  if (!encontrado) throw new Error("No encontré Chrome. Indique la ruta con la variable CHROME_PATH.");
  return encontrado;
}

// Abrimos Chrome nosotros y lo conectamos a TestCafé. En algunos Windows, cuando
// TestCafé lanza Chrome por su cuenta, el navegador nunca termina de conectarse.
async function conectarChrome(testcafe) {
  const conexion = await testcafe.createBrowserConnection();
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "saludguard-e2e-"));
  const args = [
    "--headless=new",
    `--user-data-dir=${perfil}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--disable-search-engine-choice-screen",
    "--window-size=1366,900",
  ];
  if (process.getuid && process.getuid() === 0) args.push("--no-sandbox");
  const listo = new Promise((resolve) => conexion.once("ready", resolve));
  const chrome = spawn(buscarChrome(), [...args, conexion.url], { stdio: "ignore" });
  procesos.push(chrome);
  const resultado = await Promise.race([listo.then(() => "ok"), new Promise((r) => setTimeout(() => r("tiempo"), 60000))]);
  if (resultado !== "ok") throw new Error("Chrome no se conectó con TestCafé en 60 segundos.");
  return conexion;
}

(async () => {
  if (!(await puertoLibre(PORT))) {
    console.error(`\nEl puerto ${PORT} está ocupado (seguramente quedó prendido de una ejecución anterior).`);
    console.error(WIN
      ? `Ciérrelo con:  netstat -ano | findstr :${PORT}   y luego   taskkill /PID <número> /F\n`
      : `Ciérrelo con:  lsof -ti :${PORT} | xargs kill\n`);
    process.exit(1);
  }

  fs.mkdirSync(OUT, { recursive: true });
  levantarApp();

  let fallidos = 1;
  let testcafe;
  try {
    await esperarApp(`http://localhost:${PORT}/`);
    testcafe = await createTestCafe({ hostname: "localhost" });
    const navegador = process.env.E2E_BROWSER || (await conectarChrome(testcafe));
    const runner = testcafe.createRunner();
    // Las capturas solo cuando TestCafé maneja su propio navegador. Con el Chrome que abrimos
    // nosotros, TestCafé fotografía el escritorio completo y no solo la página.
    if (process.env.E2E_BROWSER) runner.screenshots({ path: path.join(OUT, "capturas"), takeOnFails: true });
    fallidos = await runner
      .src(process.env.E2E_SRC ? [path.resolve(process.env.E2E_SRC)] : [path.join(__dirname, "*.test.js")])
      .filter((testName, fixtureName, fixturePath, testMeta) => {
        if (SET === "defectos") return Boolean(testMeta.defecto);
        if (SET === "todos") return true;
        return !testMeta.defecto;
      })
      .browsers(navegador)
      .reporter([
        "spec",
        { name: "json", output: path.join(OUT, `testcafe-${SET}.json`) },
        { name: "xunit", output: path.join(OUT, `testcafe-${SET}.xml`) },
      ])
      .run({
        selectorTimeout: 5000,
        assertionTimeout: 5000,
        ...(process.env.E2E_TIMEOUT ? { runExecutionTimeout: Number(process.env.E2E_TIMEOUT) } : {}),
      });
  } catch (err) {
    console.error(`\n${err.message || err}`);
  } finally {
    if (testcafe) await testcafe.close();
    cerrarTodo();
  }
  console.log(`\nConjunto: ${SET} · fallidos: ${fallidos}`);
  process.exit(fallidos > 0 ? 1 : 0);
})();
