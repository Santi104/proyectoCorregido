// HU-02 Acceso según el rol · Partición de equivalencias (Pauta 3.2: un caso por rol)
import { Selector } from "testcafe";
import { url, irA, USUARIOS, MENU, iniciarSesion, rutaActual, textosMenu } from "./helpers";

fixture("HU-02 Acceso según el rol").page(url("/login"));

test.meta({ hu: "HU-02", tecnica: "Partición", clase: "CV" })(
  "CP-H02-01 ADMIN ve sus 6 opciones de menú", async (t) => {
    await iniciarSesion(USUARIOS.ADMIN.email, USUARIOS.ADMIN.clave);
    await t.expect(await textosMenu()).eql(MENU.ADMIN);
  });

test.meta({ hu: "HU-02", tecnica: "Partición", clase: "CV" })(
  "CP-H02-02 EPS ve sus 9 opciones de menú", async (t) => {
    await iniciarSesion(USUARIOS.EPS.email, USUARIOS.EPS.clave);
    await t.expect(await textosMenu()).eql(MENU.EPS);
  });

test.meta({ hu: "HU-02", tecnica: "Partición", clase: "CV" })(
  "CP-H02-03 ABOGADO ve solo Dashboard, Alertas y Reportes", async (t) => {
    await iniciarSesion(USUARIOS.ABOGADO.email, USUARIOS.ABOGADO.clave);
    await t.expect(await textosMenu()).eql(MENU.ABOGADO);
  });

test.meta({ hu: "HU-02", tecnica: "Partición", clase: "CI" })(
  "CP-H02-04 ABOGADO que abre /usuarios vuelve al Dashboard", async (t) => {
    await iniciarSesion(USUARIOS.ABOGADO.email, USUARIOS.ABOGADO.clave);
    await irA("/usuarios");
    await t.expect(rutaActual()).eql("/dashboard");
  });

test.meta({ hu: "HU-02", tecnica: "Partición", clase: "CV" })(
  "CP-H02-05 EPS puede abrir Gestión de Usuarios", async (t) => {
    await iniciarSesion(USUARIOS.EPS.email, USUARIOS.EPS.clave);
    await irA("/usuarios");
    await t.expect(rutaActual()).eql("/usuarios")
      .expect(Selector("div").withExactText("Gestión de Usuarios").exists).ok();
  });

test.meta({ hu: "HU-02", tecnica: "Partición", clase: "CI" })(
  "CP-H02-06 sin sesión, /dashboard redirige al login", async (t) => {
    await irA("/dashboard");
    await t.expect(rutaActual()).eql("/login");
  });
