// HU-04 Registrar tutela · Partición de equivalencias (Pautas 4 y 3.2) y valores límite (Pauta 1)
import { url, USUARIOS, iniciarSesion, registrarTutela, leerStorage, totalTutelas, campo, textosRecientes, etiquetaReciente } from "./helpers";

fixture("HU-04 Registrar tutela")
  .page(url("/login"))
  .beforeEach(async () => {
    await iniciarSesion(USUARIOS.EPS.email, USUARIOS.EPS.clave);
  });

async function seRegistra(t, datos) {
  const antes = await totalTutelas();
  await registrarTutela(datos);
  const tutelas = await leerStorage("SG_TUTELAS");
  await t.expect(tutelas.length).eql(antes + 1).expect(tutelas[0].radicado).eql(datos.radicado);
}

async function noSeRegistra(t, datos) {
  const antes = await totalTutelas();
  await registrarTutela(datos);
  await t.expect(await totalTutelas()).eql(antes);
}

test.meta({ hu: "HU-04", tecnica: "Partición", clase: "CV" })(
  "CP-H04-01 datos válidos: se registra en RECEPCION, sin responsable y de primera", async (t) => {
    await seRegistra(t, { radicado: "T-2026-000101" });
    const [nueva] = await leerStorage("SG_TUTELAS");
    await t.expect(nueva.stage).eql("RECEPCION").expect(nueva.assignedToUserId).notOk();
    await t.expect((await textosRecientes())[0]).eql("T-2026-000101");
    await t.expect(campo("Accionante (Paciente)").value).eql("");
  });

test.meta({ hu: "HU-04", tecnica: "Partición", clase: "CI" })(
  "CP-H04-02 radicado vacío: no se registra", async (t) => {
    await noSeRegistra(t, { radicado: "" });
  });

test.meta({ hu: "HU-04", tecnica: "Partición", clase: "CI" })(
  "CP-H04-03 radicado con solo espacios: no se registra", async (t) => {
    await noSeRegistra(t, { radicado: "   " });
  });

test.meta({ hu: "HU-04", tecnica: "Partición", clase: "CV" })(
  "CP-H04-04 accionante diligenciado: se registra", async (t) => {
    await seRegistra(t, { radicado: "T-2026-000104", paciente: "Laura Gómez" });
  });

test.meta({ hu: "HU-04", tecnica: "Partición", clase: "CI" })(
  "CP-H04-05 accionante vacío: no se registra", async (t) => {
    await noSeRegistra(t, { radicado: "T-2026-000105", paciente: "" });
  });

test.meta({ hu: "HU-04", tecnica: "Partición", clase: "CI" })(
  "CP-H04-06 sin fecha de notificación: no se registra", async (t) => {
    await noSeRegistra(t, { radicado: "T-2026-000106", notificacion: "" });
  });

test.meta({ hu: "HU-04", tecnica: "Partición", clase: "CI" })(
  "CP-H04-07 sin término de respuesta: no se registra", async (t) => {
    await noSeRegistra(t, { radicado: "T-2026-000107", termino: "" });
  });

test.meta({ hu: "HU-04", tecnica: "Valores límite", clase: "min-1", defecto: "BUG-02" })(
  "CP-H04-08 término un día antes de la notificación (2026-10-12): no se registra", async (t) => {
    await noSeRegistra(t, { radicado: "T-2026-000108", notificacion: "2026-10-13", termino: "2026-10-12" });
  });

test.meta({ hu: "HU-04", tecnica: "Valores límite", clase: "min" })(
  "CP-H04-09 término el mismo día de la notificación (2026-10-13): se registra", async (t) => {
    await seRegistra(t, { radicado: "T-2026-000109", notificacion: "2026-10-13", termino: "2026-10-13" });
  });

test.meta({ hu: "HU-04", tecnica: "Valores límite", clase: "min+1" })(
  "CP-H04-10 término un día después de la notificación (2026-10-14): se registra", async (t) => {
    await seRegistra(t, { radicado: "T-2026-000110", notificacion: "2026-10-13", termino: "2026-10-14" });
  });

const prioridades = [
  { id: "11", texto: "Baja", defecto: "BUG-03" },
  { id: "12", texto: "Media" },
  { id: "13", texto: "Alta" },
  { id: "14", texto: "Crítica" },
];

for (const p of prioridades) {
  const meta = { hu: "HU-04", tecnica: "Partición", clase: `CV ${p.texto}` };
  if (p.defecto) meta.defecto = p.defecto;
  test.meta(meta)(`CP-H04-${p.id} prioridad ${p.texto}: se registra con la etiqueta ${p.texto}`, async (t) => {
    const radicado = `T-2026-0001${p.id}`;
    await seRegistra(t, { radicado, prioridad: p.texto });
    await t.expect(etiquetaReciente(radicado).innerText).eql(p.texto);
  });
}
