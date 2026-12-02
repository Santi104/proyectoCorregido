// HU-09 Crear usuario · Partición de equivalencias (Pauta 4 en nombre y correo, Pauta 3.2 en el rol)
import { url, MENU, entrarComoAdminAUsuarios, crearUsuario, usuariosVisibles, filaUsuario, mensajeDuplicado, cerrarSesion, iniciarSesion, rutaActual, textosMenu } from "./helpers";

fixture("HU-09 Crear usuario")
  .page(url("/login"))
  .beforeEach(async () => {
    await entrarComoAdminAUsuarios();
  });

async function seCrea(t, datos) {
  const antes = await usuariosVisibles();
  await crearUsuario(datos);
  await t.expect(await usuariosVisibles()).eql(antes + 1);
}

async function noSeCrea(t, datos) {
  const antes = await usuariosVisibles();
  await crearUsuario(datos);
  await t.expect(await usuariosVisibles()).eql(antes);
}

test.meta({ hu: "HU-09", tecnica: "Partición", clase: "CV" })(
  "CP-H09-01 nombre diligenciado: se crea Activo con iniciales LT", async (t) => {
    await seCrea(t, { nombre: "Laura Torres", correo: "laura@demo.com" });
    const fila = filaUsuario("laura@demo.com");
    await t.expect(fila.exists).ok()
      .expect(fila.innerText).contains("Activo")
      .expect(fila.innerText).contains("LT");
  });

test.meta({ hu: "HU-09", tecnica: "Partición", clase: "CI", defecto: "BUG-04" })(
  "CP-H09-02 nombre vacío: no se crea el usuario", async (t) => {
    await noSeCrea(t, { nombre: "", correo: "sinnombre@demo.com" });
  });

test.meta({ hu: "HU-09", tecnica: "Partición", clase: "CV" })(
  "CP-H09-03 correo nuevo con formato válido: se crea", async (t) => {
    await seCrea(t, { nombre: "Pedro López", correo: "pedro.lopez@demo.com" });
  });

test.meta({ hu: "HU-09", tecnica: "Partición", clase: "CI" })(
  "CP-H09-04 correo ya registrado: muestra mensaje de duplicado", async (t) => {
    await noSeCrea(t, { nombre: "Otro Admin", correo: "admin@demo.com" });
    await t.expect(mensajeDuplicado.exists).ok();
  });

test.meta({ hu: "HU-09", tecnica: "Partición", clase: "CI" })(
  "CP-H09-05 correo ya registrado en mayúsculas: muestra mensaje de duplicado", async (t) => {
    await noSeCrea(t, { nombre: "Otro Admin", correo: "ADMIN@DEMO.COM" });
    await t.expect(mensajeDuplicado.exists).ok();
  });

test.meta({ hu: "HU-09", tecnica: "Partición", clase: "CI", defecto: "BUG-05" })(
  "CP-H09-06 correo sin formato: no se crea el usuario", async (t) => {
    await noSeCrea(t, { nombre: "Laura Torres", correo: "laura.demo.com" });
  });

test.meta({ hu: "HU-09", tecnica: "Partición", clase: "CI", defecto: "BUG-06" })(
  "CP-H09-07 correo vacío: no se crea el usuario", async (t) => {
    await noSeCrea(t, { nombre: "Laura Torres", correo: "" });
  });

const roles = [
  { id: "08", rol: "Abogado", correo: "nuevo.abogado@demo.com", menu: MENU.ABOGADO },
  { id: "09", rol: "EPS", correo: "nuevo.eps@demo.com", menu: MENU.EPS },
  { id: "10", rol: "Admin", correo: "nuevo.admin@demo.com", menu: MENU.ADMIN },
];

for (const r of roles) {
  test.meta({ hu: "HU-09", tecnica: "Partición", clase: `CV ${r.rol}` })(
    `CP-H09-${r.id} rol ${r.rol}: al entrar con el usuario creado ve el menú de su rol`, async (t) => {
      await seCrea(t, { nombre: `Nuevo ${r.rol}`, correo: r.correo, rol: r.rol, clave: "clave123" });
      await cerrarSesion();
      await iniciarSesion(r.correo, "clave123");
      await t.expect(rutaActual()).eql("/dashboard");
      await t.expect(await textosMenu()).eql(r.menu);
    });
}
