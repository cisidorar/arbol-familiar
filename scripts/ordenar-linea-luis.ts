/**
 * Ordena las fichas de la línea de Luis Humberto Balcázar hacia arriba (30 nov / 2 dic 2026), con lo que dicen las
 * actas ya transcritas. Tres cosas:
 *   1. Textos: cada hecho parte con lo que entiende cualquiera y deja después las dudas.
 *   2. Nacimientos calculados: se quita el enlace al matrimonio o a la defunción de donde salió la edad, y queda un
 *      texto simple que lo explica.
 *   3. Datos que las actas corrigen (lugares, dos personas marcadas como vivas) y nombres claros de fuentes.
 * No cambia fechas, nombres ni vínculos entre personas. Antes de escribir guarda lo que había.
 *
 *   npx tsx scripts/ordenar-linea-luis.ts            (prueba: muestra antes y después, y lo deshace)
 *   npx tsx scripts/ordenar-linea-luis.ts --apply    (escribe)
 */
import pg from "pg";
import { config } from "dotenv";
import { writeFileSync } from "node:fs";
config({ path: ".env.local", quiet: true });

/** [primeros 6 del hecho, de quién (para comprobar), texto nuevo] */
const HECHOS: [string, string, string][] = [
  ["306962", "Luis Humberto", "Nació en Culitrín, cerca de Paine, a las doce del día. Lo inscribió el 6 de enero de 1914 Manuel Jesús Quinteros, que estuvo presente en el nacimiento. Cuando nació, su papá, Juan Balcázar, ya había muerto (27 de agosto de 1913)."],
  ["5f363c", "Luis Humberto", "Causas naturales (edad avanzada)."],
  ["3780f7", "Juan Balcazar", "No se ha encontrado su acta de nacimiento. Nació en Buin, entre 1868 y 1872: la fecha se calculó con las edades de sus actas (28 años en 1900, 30 en 1902 y 45 en 1913).\nDudas: esas edades no coinciden del todo."],
  ["8a8b9e", "Clorinda", "No se ha encontrado su acta de nacimiento. Nació en Maipo, hacia 1879: la fecha se calculó con los 23 años que declaró al casarse por el civil en 1902.\nDudas: su defunción de 1915 le da 30 años (hacia 1885), lo que no calza con haberse casado por la iglesia en 1897."],
  ["3ab8ae", "Isidoro", "No se ha encontrado su acta de nacimiento. La fecha, hacia 1829, se calculó con los 20 años que declaró al casarse en 1849. Lo apoyan sus hermanos, nacidos entre 1832 y 1849 de la misma madre.\nDudas: su defunción de 1900 le da 90 años (hacia 1810)."],
  ["097bb3", "Pabla", "No se ha encontrado su acta de nacimiento. La fecha, hacia 1829, se calculó con los 80 años que dice su defunción de 1909.\nDudas: al casarse en 1849 declaró 23 años (hacia 1826)."],
  ["23bda7", "Juan Balcazar", "Matrimonio civil, inscripción n.º 22 en Paine, a las doce y media. Él declaró 30 años, era empleado y vivía en El Escorial; ella declaró 23 años y no anotó oficio. Los dos figuran solteros, aunque ya se habían casado por la iglesia el 27 de diciembre de 1897."],
  ["f77dda", "Clorinda", "Matrimonio civil, inscripción n.º 22 en Paine, a las doce y media. Él declaró 30 años, era empleado y vivía en El Escorial; ella declaró 23 años y no anotó oficio. Los dos figuran solteros, aunque ya se habían casado por la iglesia el 27 de diciembre de 1897."],
  ["a8901e", "Juan Balcazar", "Murió de neumonía a las cuatro y media de la tarde. El acta anota su domicilio en Eleuterio Ramírez 764, en Santiago, y como lugar de la muerte «el indicado»: parece decir que fue en su casa. Antes figuraba el Hospital Moneda, pero el acta no lo dice."],
  ["9e56b9", "Juan Balcazar", "Lo sepultaron en un nicho perpetuo (D-7, n.º 16, muro de circunvalación) del Cementerio Católico Parroquial de Santiago: el 28 de agosto de 1913 se pagaron 160 pesos, y el libro del cementerio lo anota el 29 (Sepultaciones 1913).\nDudas: el pase del Registro Civil decía «Cementerio General», y falta confirmar si es el de Recoleta."],
  ["de2c97", "Clorinda", "Murió de pulmonía en Culitrín, a las tres de la tarde. El acta la anota como viuda de Juan Balcázar y le da 30 años. Avisó un hombre de 27 años que parece ser su hermano Isaías."],
  ["bcd193", "Isidoro", "Murió de cólico en El Escorial, a las cuatro de la tarde. Avisó Juan Balcázar, de 28 años, que firmó el acta; por la edad y el domicilio, sería su hijo Juan. El acta le da 90 años."],
  ["bb4c14", "Pabla", "Murió de un ataque al corazón en El Escorial, a las nueve de la mañana. El acta la anota como viuda de Isidoro Balcázar y le da 80 años. Avisó Gumercindo Balcázar, un gañán de 23 años que no sabía firmar.\nDudas: nombra como sus padres a Belisario Araya y Pabla Zúñiga, pero en su matrimonio de 1849 figura como hija de Anastacia Araya."],
  ["9006f1", "Carlota", "Se conoce su bautizo en Maipo: nació el 5 de mayo de 1857, hija de Pedro Quintero y Pastora García; madrina Ynés Gómez.\nDudas: otros documentos dan otras edades: su defunción de 1920 le calcula 75 años (hacia 1845) y su matrimonio de 1878, 15 (hacia 1863). Como los padres se casaron en 1846, 1845 no calza; se usa la fecha del bautizo, que es la única con día y mes."],
];

/** Nacimientos calculados: se quita el enlace (la fuente) de donde salió la edad. [primeros 8 de la cita, de quién] */
const CITAS_QUITAR: [string, string][] = [
  ["955027af", "Juan Balcazar"],
  ["f984d398", "Clorinda"],
  ["5c339e0f", "Isidoro"],
  ["ff452bf0", "Pabla"],
];

/** Nombres claros de fuentes. [primeros 8 de la fuente, nombre viejo, nombre nuevo] */
const FUENTES: [string, string, string][] = [
  ["288c8f8a", "familysearch.org", "Sepultura de Carlota Quintero García, Cementerio General de Santiago (índice de FamilySearch)"],
  ["7028c716", "familysearch.org", "Defunción de Carlota Quintero García, 1920 (Registro Civil, Santiago; índice de FamilySearch)"],
  ["0bb09a13", "FamilySearch – defunción de Pabla Araya Zúñiga, 1909 (Registro Civil, La Champa)", "FamilySearch – defunción de Pabla Araya Zúñiga, 1909 (Registro Civil, Paine)"],
];

/** Lugares que corrigen las actas. [primeros 6 del hecho, de quién, lugar nuevo (id completo), nombre para mostrar] */
const LUGARES: [string, string, string, string][] = [
  ["a8901e", "Juan Balcazar", "31ecafb6-4753-477e-b637-e1ba4c153990", "Santiago, Chile"],
  ["de2c97", "Clorinda", "28510b5d-0de7-4614-a2b9-60f85c04d8b2", "Culitrín"],
  ["bcd193", "Isidoro", "7dc9bd3b-82ea-4de2-8bea-04a47bbf33ce", "Escorial"],
  ["f539ff", "Pabla", "4b626e3b-1665-47ec-a09e-fc15d467117d", "Cementerio Parroquial de Buin"],
];

/** Antepasados de siete generaciones atrás marcados como vivos. [primeros 8, nombre] */
const VIVOS: [string, string][] = [
  ["9cc9edbe", "Isidro García"],
  ["11740e88", "Lucia Marchan"],
];

async function main() {
  const apply = process.argv.includes("--apply");
  const url = (process.env.DATABASE_URL || process.env.SUPABASE_DATABASE_URL)!;
  const c = new pg.Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false } });
  await c.connect();
  const antes: Record<string, unknown>[] = [];
  const uno = async (sql: string, args: unknown[], que: string) => {
    const { rows } = await c.query(sql, args);
    if (rows.length !== 1) throw new Error(`${que}: esperaba 1 y hay ${rows.length}`);
    return rows[0];
  };
  const cambio = (que: string, viejo: unknown, nuevo: unknown) => console.log(`\n## ${que}\n  ANTES : ${String(viejo ?? "(vacío)").replace(/\n/g, " ⏎ ")}\n  DESPUÉS: ${String(nuevo ?? "(vacío)").replace(/\n/g, " ⏎ ")}`);
  const evento = (prefijo: string) =>
    `select e.id, e.event_type, e.description, e.origin, e.place_id, pl.raw_text lugar,
            coalesce(n.display_name, (select string_agg(n2.display_name, ' y ') from families f join person_names n2 on n2.person_id in (f.partner1_id, f.partner2_id) and n2.is_primary where f.id = e.family_id)) quien
       from events e left join places pl on pl.id = e.place_id left join person_names n on n.person_id = e.person_id and n.is_primary
      where left(e.id::text, ${prefijo.length}) = $1`;
  try {
    await c.query("begin");

    console.log("======== 1. TEXTOS ========");
    for (const [id, quien, texto] of HECHOS) {
      const e = await uno(evento(id), [id], id);
      if (!e.quien.includes(quien)) throw new Error(`${id}: es de ${e.quien}, no de ${quien}`);
      antes.push({ tabla: "events", id: e.id, description: e.description, origin: e.origin });
      cambio(`${e.quien} · ${e.event_type}`, e.description, texto);
      // "manual": una nueva importación no pisa lo corregido.
      await c.query(`update events set description = $2, origin = 'manual', updated_at = now() where id = $1`, [e.id, texto]);
    }

    console.log("\n\n======== 2. NACIMIENTOS: SE QUITA EL ENLACE DE DONDE SE CALCULÓ LA EDAD ========");
    for (const [id, quien] of CITAS_QUITAR) {
      const ci = await uno(
        `select to_jsonb(ci) fila, s.title, s.url, ci.transcription, e.event_type, n.display_name
           from citations ci join sources s on s.id = ci.source_id join events e on e.id = ci.event_id join person_names n on n.person_id = e.person_id and n.is_primary
          where left(ci.id::text, 8) = $1`, [id], `cita ${id}`,
      );
      if (ci.event_type !== "BIRT" || !ci.display_name.includes(quien)) throw new Error(`${id}: no es el nacimiento de ${quien}`);
      antes.push({ tabla: "citations", fila: ci.fila });
      cambio(`${ci.display_name} · Fuentes del nacimiento`, `${ci.title} — ${ci.url} (${ci.transcription ?? "sin cita"})`, "(sin fuente: lo explica el texto)");
      await c.query(`delete from citations where id = $1`, [ci.fila.id]);
    }

    console.log("\n\n======== 3. NOMBRES CLAROS DE FUENTES ========");
    for (const [id, viejo, nuevo] of FUENTES) {
      const s = await uno(`select s.id, s.title, (select count(*)::int from citations x where x.source_id = s.id) usos from sources s where left(s.id::text, 8) = $1`, [id], `fuente ${id}`);
      if (s.title !== viejo) throw new Error(`fuente ${id}: ya no se llama «${viejo}»`);
      if (s.usos !== 1) throw new Error(`fuente ${id}: la usan ${s.usos} hechos; no la renombro`);
      antes.push({ tabla: "sources", id: s.id, title: s.title });
      cambio(`Nombre de fuente (${id})`, s.title, nuevo);
      await c.query(`update sources set title = $2 where id = $1`, [s.id, nuevo]);
    }

    console.log("\n\n======== 4. LUGARES QUE CORRIGEN LAS ACTAS ========");
    for (const [id, quien, lugarId, nombre] of LUGARES) {
      const e = await uno(evento(id), [id], id);
      if (!e.quien.includes(quien)) throw new Error(`${id}: es de ${e.quien}, no de ${quien}`);
      await uno(`select 1 from places where id = $1`, [lugarId], `lugar ${nombre}`);
      antes.push({ tabla: "events", id: e.id, place_id: e.place_id });
      cambio(`${e.quien} · ${e.event_type} · lugar`, e.lugar, nombre);
      await c.query(`update events set place_id = $2, updated_at = now() where id = $1`, [e.id, lugarId]);
    }

    console.log("\n\n======== 5. ANTEPASADOS MARCADOS COMO VIVOS ========");
    for (const [id, nombre] of VIVOS) {
      const p = await uno(
        `select p.id, p.is_living, n.display_name, (select count(*)::int from users u where u.person_id = p.id) cuentas
           from persons p join person_names n on n.person_id = p.id and n.is_primary where left(p.id::text, 8) = $1`, [id], nombre,
      );
      if (p.display_name !== nombre) throw new Error(`${id}: es ${p.display_name}`);
      if (p.cuentas) throw new Error(`${nombre}: tiene una cuenta vinculada`);
      antes.push({ tabla: "persons", id: p.id, is_living: p.is_living });
      cambio(`${nombre} · estado`, p.is_living ? "vive" : "fallecido", "fallecido (su hija se casó en 1846)");
      await c.query(`update persons set is_living = false, updated_at = now() where id = $1`, [p.id]);
    }

    if (apply) {
      const copia = "data/linea-luis-antes.json";
      writeFileSync(copia, JSON.stringify(antes, null, 1), { flag: "wx" });
      await c.query("commit");
      console.log(`\n\nGuardado. Lo anterior quedó en ${copia}`);
    } else {
      await c.query("rollback");
      console.log("\n\nPrueba correcta. No se guardó nada.");
    }
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    await c.end();
  }
}
main();
