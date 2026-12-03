// HU-10 Activar y desactivar usuario · HU-11 Eliminar usuario
// Partición de equivalencias (Pauta 3.2: estados ACTIVO, CONGELADO y ELIMINADO)
import { url, USUARIOS, entrarComoAdminAUsuarios, accion, filaUsuario, cerrarSesion, iniciarSesion, rutaActual, mensajeError } from "./helpers";

fixture("HU-10 y HU-11 Estado del usuario")
  .page(url("/login"))
  .beforeEach(async () => {
    await entrarComoAdminAUsuarios();
  });

test.meta({ hu: "HU-10", tecnica: "Partición", clase: "ACTIVO" })(
  "CP-H10-01 congelar un usuario activo lo deja Congelado con botón Activar", async (t) => {
    await t.click(accion(USUARIOS.EPS.email, "Congelar"));
    await t.expect(filaUsuario(USUARIOS.EPS.email).innerText).contains("Congelado")
      .expect(accion(USUARIOS.EPS.email, "Activar").exists).ok();
  });

test.meta({ hu: "HU-10", tecnica: "Partición", clase: "CONGELADO" })(
  "CP-H10-02 activar un usuario congelado le devuelve el acceso", async (t) => {
    await t.click(accion(USUARIOS.EPS.email, "Congelar")).click(accion(USUARIOS.EPS.email, "Activar"));
    await t.expect(filaUsuario(USUARIOS.EPS.email).innerText).contains("Activo");
    await cerrarSesion();
    await iniciarSesion(USUARIOS.EPS.email, USUARIOS.EPS.clave);
    await t.expect(rutaActual()).eql("/dashboard");
  });

test.meta({ hu: "HU-11", tecnica: "Partición", clase: "ELIMINADO" })(
  "CP-H11-01 eliminar un usuario lo quita de la lista", async (t) => {
    await t.click(accion(USUARIOS.ABOGADO.email, "Eliminar"));
    await t.expect(filaUsuario(USUARIOS.ABOGADO.email).exists).notOk();
  });

test.meta({ hu: "HU-11", tecnica: "Partición", clase: "ELIMINADO" })(
  "CP-H11-02 un usuario eliminado no puede iniciar sesión", async (t) => {
    await t.click(accion(USUARIOS.ABOGADO.email, "Eliminar"));
    await cerrarSesion();
    await iniciarSesion(USUARIOS.ABOGADO.email, USUARIOS.ABOGADO.clave);
    await t.expect(mensajeError.exists).ok().expect(rutaActual()).eql("/login");
  });
