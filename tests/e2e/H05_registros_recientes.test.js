// HU-05 Registros recientes · Valores límite (Pauta 4: conjunto ordenado, primer y último elemento)
import { url, irA, USUARIOS, iniciarSesion, registrarTutela, textosRecientes } from "./helpers";

fixture("HU-05 Registros recientes")
  .page(url("/login"))
  .beforeEach(async () => {
    await iniciarSesion(USUARIOS.EPS.email, USUARIOS.EPS.clave);
  });

test.meta({ hu: "HU-05", tecnica: "Valores límite", clase: "máximo" })(
  "CP-H05-01 el panel muestra como máximo 3 tutelas", async (t) => {
    await registrarTutela({ radicado: "T-2026-000201" });
    await t.expect((await textosRecientes()).length).eql(3);
  });

test.meta({ hu: "HU-05", tecnica: "Valores límite", clase: "primer elemento" })(
  "CP-H05-02 la tutela recién registrada aparece de primera", async (t) => {
    await registrarTutela({ radicado: "T-2026-000202" });
    await t.expect((await textosRecientes())[0]).eql("T-2026-000202");
  });

test.meta({ hu: "HU-05", tecnica: "Valores límite", clase: "último elemento" })(
  "CP-H05-03 al registrar una nueva, la que estaba de tercera sale del panel", async (t) => {
    await irA("/recepcion");
    const antes = await textosRecientes();
    await registrarTutela({ radicado: "T-2026-000203" });
    const despues = await textosRecientes();
    await t.expect(despues).notContains(antes[2]).expect(despues[2]).eql(antes[1]);
  });
