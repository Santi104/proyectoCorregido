// HU-03 Cerrar sesión · Partición de equivalencias
import { url, irA, USUARIOS, iniciarSesion, cerrarSesion, rutaActual, leerStorage } from "./helpers";

fixture("HU-03 Cerrar sesión").page(url("/login"));

test.meta({ hu: "HU-03", tecnica: "Partición", clase: "CV" })(
  "CP-H03-01 cerrar sesión vuelve al login y borra la sesión", async (t) => {
    await iniciarSesion(USUARIOS.EPS.email, USUARIOS.EPS.clave);
    await cerrarSesion();
    await t.expect(rutaActual()).eql("/login");
    const sesion = await leerStorage("SG_AUTH");
    await t.expect(sesion.user).eql(null);
  });

test.meta({ hu: "HU-03", tecnica: "Partición", clase: "CI" })(
  "CP-H03-02 después de cerrar sesión, /dashboard redirige al login", async (t) => {
    await iniciarSesion(USUARIOS.EPS.email, USUARIOS.EPS.clave);
    await cerrarSesion();
    await irA("/dashboard");
    await t.expect(rutaActual()).eql("/login");
  });
