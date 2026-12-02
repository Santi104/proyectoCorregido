// HU-01 Iniciar sesión · Partición de equivalencias (Pauta 4)
import { Selector } from "testcafe";
import { url, irA, USUARIOS, iniciarSesion, cerrarSesion, rutaActual, mensajeError, boton, accion } from "./helpers";

fixture("HU-01 Iniciar sesión").page(url("/login"));

test.meta({ hu: "HU-01", tecnica: "Partición", clase: "CV" })(
  "CP-H01-01 usuario activo con clave correcta entra al Dashboard", async (t) => {
    await iniciarSesion(USUARIOS.EPS.email, USUARIOS.EPS.clave);
    await t.expect(rutaActual()).eql("/dashboard");
  });

test.meta({ hu: "HU-01", tecnica: "Partición", clase: "CI" })(
  "CP-H01-02 correo no registrado: muestra Credenciales inválidas", async (t) => {
    await iniciarSesion("noexiste@demo.com", "123456");
    await t.expect(mensajeError.exists).ok().expect(rutaActual()).eql("/login");
  });

test.meta({ hu: "HU-01", tecnica: "Partición", clase: "CI" })(
  "CP-H01-03 clave incorrecta: muestra Credenciales inválidas", async (t) => {
    await iniciarSesion(USUARIOS.EPS.email, "999999");
    await t.expect(mensajeError.exists).ok().expect(rutaActual()).eql("/login");
  });

test.meta({ hu: "HU-01", tecnica: "Partición", clase: "CI" })(
  "CP-H01-04 correo y clave vacíos: muestra Credenciales inválidas", async (t) => {
    await iniciarSesion("", "");
    await t.expect(mensajeError.exists).ok().expect(rutaActual()).eql("/login");
  });

test.meta({ hu: "HU-01", tecnica: "Partición", clase: "CI" })(
  "CP-H01-05 usuario congelado no puede entrar", async (t) => {
    await iniciarSesion(USUARIOS.ADMIN.email, USUARIOS.ADMIN.clave);
    await irA("/usuarios");
    await t.click(accion(USUARIOS.EPS.email, "Congelar"));
    await cerrarSesion();
    await iniciarSesion(USUARIOS.EPS.email, USUARIOS.EPS.clave);
    await t.expect(mensajeError.exists).ok().expect(rutaActual()).eql("/login");
  });

test.meta({ hu: "HU-01", tecnica: "Partición", clase: "CV" })(
  "CP-H01-06 correo en mayúsculas entra al Dashboard", async (t) => {
    await iniciarSesion("EPS@DEMO.COM", USUARIOS.EPS.clave);
    await t.expect(rutaActual()).eql("/dashboard");
  });

test.meta({ hu: "HU-01", tecnica: "Partición", clase: "CV", defecto: "BUG-01" })(
  "CP-H01-07 botón de demostración Admin Sistema entra al Dashboard", async (t) => {
    await t.click(Selector("button").withText("Admin Sistema")).click(boton("Iniciar Sesión"));
    await t.expect(rutaActual()).eql("/dashboard");
  });
