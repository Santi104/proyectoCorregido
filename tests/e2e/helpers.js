// Utilidades compartidas por las pruebas funcionales (TestCafé).
import { Selector, ClientFunction, t } from "testcafe";

export const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:4173";
export const url = (path) => `${BASE_URL}${path}`;

// Usuarios del seed de la aplicación (clave 123456)
export const USUARIOS = {
  ADMIN: { email: "admin@demo.com", clave: "123456", nombre: "Admin" },
  EPS: { email: "eps@demo.com", clave: "123456" },
  ABOGADO: { email: "abogado@demo.com", clave: "123456" },
};

// Menú esperado por rol (criterios de HU-02)
export const MENU = {
  ADMIN: ["Dashboard", "Gestión Documental", "Cumplimiento", "Alertas", "Reportes", "Gestión Usuarios"],
  EPS: ["Dashboard", "Recepción Tutelas", "Análisis y Revisión", "Contestaciones", "Gestión Documental", "Alertas", "Reportes", "Centro de Recursos", "Mi Equipo"],
  ABOGADO: ["Dashboard", "Alertas", "Reportes"],
};

// Campos: los componentes Input/Select envuelven el control dentro de su <label>
export const campo = (etiqueta) => Selector("label").withText(etiqueta).find("input, select, textarea");
export const boton = (texto) => Selector("button").withExactText(texto);

export const rutaActual = ClientFunction(() => window.location.pathname);

// Cambia de página dentro de la app, sin recargar (como un clic en el menú).
// Recargar con t.navigateTo hacía que en Chrome 158 se perdiera lo guardado en localStorage.
const cambiarRuta = ClientFunction((ruta) => {
  window.history.pushState({}, "", ruta);
  window.dispatchEvent(new PopStateEvent("popstate"));
});
export async function irA(ruta) {
  await cambiarRuta(ruta);
}
export const leerStorage = ClientFunction((clave) => JSON.parse(window.localStorage.getItem(clave) || "null"));

// Login
export const loginEmail = Selector("label").withText("Correo Electrónico").find("input");
export const loginClave = Selector("label").withText("Contraseña").find("input");
export const mensajeError = Selector("div").withExactText("Credenciales inválidas.");

export async function escribir(selector, valor) {
  if (valor === "") {
    await t.selectText(selector).pressKey("delete");
  } else {
    await t.typeText(selector, valor, { replace: true, paste: true });
  }
}

// Espera a que el login termine: la sesión quedó guardada o salió el mensaje de error.
// La app guarda la sesión un instante después del clic; si la prueba salta de página
// antes, la sesión se pierde (pasaba en equipos más lentos).
const esperarResultadoLogin = ClientFunction(() => new Promise((resolve) => {
  const inicio = Date.now();
  (function revisar() {
    let sesion = null;
    try { sesion = JSON.parse(window.localStorage.getItem("SG_AUTH") || "null"); } catch (e) { sesion = null; }
    const error = Array.from(document.querySelectorAll("div")).some((d) => d.textContent === "Credenciales inválidas.");
    if ((sesion && sesion.user) || error || Date.now() - inicio > 8000) return resolve();
    setTimeout(revisar, 100);
  })();
}));

export async function iniciarSesion(email, clave) {
  if ((await rutaActual()) !== "/login") await irA("/login");
  await escribir(loginEmail, email);
  await escribir(loginClave, clave);
  await t.click(boton("Iniciar Sesión"));
  await esperarResultadoLogin();
}

// Espera a que la sesión quede borrada antes de seguir (mismo motivo que en el login)
const esperarSesionCerrada = ClientFunction(() => new Promise((resolve) => {
  const inicio = Date.now();
  (function revisar() {
    let sesion = null;
    try { sesion = JSON.parse(window.localStorage.getItem("SG_AUTH") || "null"); } catch (e) { sesion = null; }
    if (!sesion || !sesion.user || Date.now() - inicio > 8000) return resolve();
    setTimeout(revisar, 100);
  })();
}));

export async function cerrarSesion() {
  await t.click(boton("Cerrar Sesión"));
  await esperarSesionCerrada();
}

// Menú lateral
export const itemsMenu = Selector("nav a");
export async function textosMenu() {
  const n = await itemsMenu.count;
  const textos = [];
  for (let i = 0; i < n; i++) textos.push((await itemsMenu.nth(i).innerText).trim());
  return textos;
}

// Recepción de tutelas
export const radicadosRecientes = Selector("div").withText(/^T-\d{4}-/).filter((n) => n.children.length === 0);
export const etiquetaReciente = (radicado) =>
  Selector("div").withExactText(radicado).filter((n) => n.children.length === 0).parent().parent().find("span");

export async function textosRecientes() {
  const n = await radicadosRecientes.count;
  const textos = [];
  for (let i = 0; i < n; i++) textos.push((await radicadosRecientes.nth(i).innerText).trim());
  return textos;
}

export async function totalTutelas() {
  return ((await leerStorage("SG_TUTELAS")) || []).length;
}

export async function registrarTutela(datos) {
  const d = {
    radicado: "T-2026-000100",
    paciente: "Laura Gómez",
    notificacion: "2026-10-13",
    termino: "2026-10-15",
    servicio: "Resonancia magnética",
    prioridad: "Alta",
    ...datos,
  };
  await irA("/recepcion");
  await escribir(campo("Número de Radicado"), d.radicado);
  await t.click(campo("Juzgado")).click(campo("Juzgado").find("option").withText("Juzgado 15 Civil Municipal"));
  await escribir(campo("Accionante (Paciente)"), d.paciente);
  if (d.notificacion) await t.typeText(campo("Fecha de Notificación"), d.notificacion, { replace: true });
  if (d.termino) await t.typeText(campo("Término de Respuesta"), d.termino, { replace: true });
  await escribir(campo("Servicio Solicitado"), d.servicio);
  await t.click(campo("Prioridad")).click(campo("Prioridad").find("option").withExactText(d.prioridad));
  await t.click(boton("Registrar Tutela"));
}

// Gestión de usuarios
export const filaUsuario = (correo) => Selector("div").withExactText(correo).parent();
export const accion = (correo, texto) => filaUsuario(correo).find("button").withExactText(texto);
export const mensajeDuplicado = Selector("div").withExactText("Ya existe un usuario con ese correo.");

export async function usuariosVisibles() {
  return ((await leerStorage("SG_USERS")) || []).filter((u) => u.status !== "DELETED").length;
}

export async function crearUsuario({ nombre = "Laura Torres", correo = "laura@demo.com", rol = "Abogado", clave = "clave123" } = {}) {
  await escribir(campo("Nombre completo"), nombre);
  await escribir(campo("Correo"), correo);
  await t.click(campo("Rol")).click(campo("Rol").find("option").withExactText(rol));
  await escribir(campo("Contraseña (demo)"), clave);
  await t.click(boton("Crear Usuario"));
}

export async function entrarComoAdminAUsuarios() {
  await iniciarSesion(USUARIOS.ADMIN.email, USUARIOS.ADMIN.clave);
  await t.expect(rutaActual()).eql("/dashboard");
  await irA("/usuarios");
}
