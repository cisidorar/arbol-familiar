/**
 * Carga lo que traen las fotos subidas en Tareas (18 nov 2026).
 *  - Daniel Zamora y Natividad Galdames (San Esteban, 18 oct 1881, partida 1174): cita del acta; Daniel figura como
 *    hijo natural de «Carmen Zamora» (sin «Lobos»); se ajusta la nota de teoría.
 *  - Rosa Elvira Canelo: bautizo del 12 mar 1896 (Viña del Mar): hija legítima de José Canelo y Petronila Montesino;
 *    nota con la duda entre Petronila y Digna. No se mueve a nadie de unión.
 *  - Elena Varas Sepúlveda: se agregan sus padres, Mayoriano Varas y Josefa Sepúlveda (acta de Curicó, 1885).
 *  - Juan de Dios Ruz y María Martínez: cita de la información matrimonial de julio de 1890.
 * No borra nada. Se puede correr más de una vez (si ya está cargado, avisa y no hace nada).
 *
 *   npm run db:cargar-fotos-18-nov            (prueba: hace todo y lo deshace)
 *   npm run db:cargar-fotos-18-nov -- --apply (escribe)
 */
import dotenv from "dotenv";
import { getPool } from "../src/lib/db/pool";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });

const APPLY = process.argv.includes("--apply");

const SQL = `
do $$
declare
 t uuid := '31ddebe4-5f5e-4cf7-93d5-9d415c5863b8';
 u uuid := '02e62add-ebae-4861-a58c-348e8d8a82ba';
 un text := 'Catalina Isidora Riquelme Zamora';
 daniel uuid := '208d1cca-12c2-4d4b-8f1b-860c4a5a21d8';
 rosa uuid := '43c9927e-9d34-441b-bec1-408fd316b484';
 elena uuid := '84768f09-f6c0-4698-86bc-f83cdd838b47';
 juanisidro uuid := 'f1675f66-f973-4c4a-9f8a-ee254bd7b606';
 s_dan uuid; s_ros uuid; s_ele uuid; s_jd uuid;
 ev_ros uuid; ev_mar_ji uuid;
 ev_mar_jd uuid := '215169f9-e701-4cc3-957b-526802e47df5';
 ev_mar_dan uuid := '5640f0e4-2ff0-474c-a299-11fba5cbc745';
 may uuid := gen_random_uuid(); jos uuid := gen_random_uuid(); fam uuid := gen_random_uuid();
 old_notes text;
begin
 insert into sources(tree_id,title,url) values (t,'Matrimonio de Daniel Zamora y Natividad Galdames, San Esteban, 18 oct 1881 (foto subida a Tareas)',null) returning id into s_dan;
 insert into citations(source_id,event_id,page,transcription) values (s_dan,ev_mar_dan,'Parroquia de San Esteban, partida nº 1174 (libro pp. 114-115)',
  'Daniel Zamora, natural i domiciliario de esta, hijo natural de Carmen Zamora, con Natividad Galdames, natural i domiciliaria de esta, hija lejítima de Juan Galdames i de María Mandiola; testigos Ambrosio (apellido poco legible) i Pedro Zamora. Cura Rafael Frías i Domínguez.');
 update persons set theory_note='El acta de matrimonio de 1881 lo da como hijo natural de Carmen Zamora (sin padre). Falta confirmar que esa Carmen sea Carmen Zamora Lobos (bautizada en 1840, hija de Juan Pascual Zamora y Lorenza Lobo): desde ella hacia arriba sigue siendo teoría.', edited_at=now(), edited_by=u where id=daniel;
 insert into change_log(tree_id,user_id,user_name,person_id,person_name,entity,entity_id,action,before,after) values
  (t,u,un,daniel,'Daniel Zamora','event',ev_mar_dan,'update',null,'{"cita":"Acta de matrimonio, San Esteban, 18 oct 1881, partida 1174: hijo natural de Carmen Zamora; Natividad hija legítima de Juan Galdames y María Mandiola"}'::jsonb);

 insert into sources(tree_id,title,url) values (t,'Chile, registros parroquiales y diocesanos, 1633-2015 (FamilySearch)','https://www.familysearch.org/ark:/61903/1:1:6ZT5-Q6HZ') returning id into s_ros;
 insert into events(tree_id,person_id,event_type,date_text,date_from,date_to,place_id,description,origin,updated_by,needs_review)
  values (t,rosa,'BAPM','12 MAR 1896','1896-03-12','1896-03-12','a4d7bc98-ca8c-4633-80c7-a5afe3afd5e8','Parroquia Nuestra Señora de Dolores del Mar. "De veintitrés días nacida" (nacida el 17 de febrero), hija legítima de José Canelo y de Petronila Montesino, feligreses de la parroquia. Padrinos: Alejandro (apellido poco legible) y Petronila Narváez (lectura probable). Falta confirmar que sea nuestra Rosa Elvira.','manual',u,false) returning id into ev_ros;
 insert into citations(source_id,event_id,page,transcription) values (s_ros,ev_ros,'Libro de bautizos, pp. 433-434 (foto subida a Tareas)','Rosa Elvira, de veintitrés días nacida, hija lejítima de José Canelo i de Petronila Montesino, feligreses de esta parroquia. Cura i Vicario Eliseo Lisboa.');
 select coalesce(notes,'') into old_notes from persons where id=rosa;
 update persons set notes=trim(old_notes||E'\\n'||'Bautizo del 12 de marzo de 1896 (Viña del Mar): hija legítima de José Canelo y Petronila Montesino. La tradición familiar nombra a Digna Frez Carvallo; falta confirmar cuál es la madre y que esta sea nuestra Rosa Elvira.'),
  theory_note='Padres sin acta que confirme que la Rosa Elvira de Viña del Mar (bautizo del 12 mar 1896) sea la nuestra. Ese bautizo dice hija legítima de José Canelo y Petronila Montesino; la tradición familiar dice que su madre fue Digna Frez Carvallo. Falta el certificado de matrimonio, el de defunción (1975) o el de nacimiento de uno de sus hijos.', edited_at=now(), edited_by=u where id=rosa;
 insert into change_log(tree_id,user_id,user_name,person_id,person_name,entity,entity_id,action,before,after) values
  (t,u,un,rosa,'Rosa Elvira Canelo Frez','event',ev_ros,'create',null,'{"type":"BAPM","date":"12 de marzo de 1896","place":"Viña del Mar, Valparaíso, Chile","sourceUrl":"https://www.familysearch.org/ark:/61903/1:1:6ZT5-Q6HZ"}'::jsonb);

 insert into sources(tree_id,title,url) values (t,'Matrimonio de Juan Isidro Martínez y Elena Varas, Curicó, 1885 (foto subida a Tareas)',null) returning id into s_ele;
 insert into persons(id,tree_id,sex,is_living,notes) values (may,t,'M',false,'Nombre leído en la foto del acta de matrimonio de su hija Elena (Curicó, 1885); la lectura del nombre y del apellido es incierta.'),(jos,t,'F',false,'Leída en la misma acta como madre de Elena.');
 insert into person_names(person_id,name_type,display_name,is_primary) values (may,'birth','Mayoriano Varas',true),(jos,'birth','Josefa Sepúlveda',true);
 insert into families(id,tree_id,partner1_id,partner2_id,union_type) values (fam,t,may,jos,'marriage');
 insert into family_children(family_id,child_id,filiation) values (fam,elena,'biological');
 insert into citations(source_id,family_id,page,transcription) values (s_ele,fam,'Curicó, partida nº 2955 (libro pp. 790-791)','Elena, soltera, natural del curato, hija lejítima de Mayoriano(?) Varas i de Josefa Sepúlveda; casada con Juan Isidro Martínez, hijo lejítimo de Juan Martínez i de Francisca Ruz.');
 select e.id into ev_mar_ji from events e join families f on f.id=e.family_id where e.event_type='MARR' and juanisidro in (f.partner1_id,f.partner2_id) limit 1;
 if ev_mar_ji is not null then insert into citations(source_id,event_id,page,transcription) values (s_ele,ev_mar_ji,'Curicó, partida nº 2955 (libro pp. 790-791)','Juan Isidro Martínez, soltero, hijo lejítimo de Juan Martínez i de Francisca Ruz, con Elena Varas(?), hija lejítima de Mayoriano(?) Varas i de Josefa Sepúlveda. La fecha de la partida y la del índice (28 sep 1885) no calzan: revisar.'); end if;
 insert into change_log(tree_id,user_id,user_name,person_id,person_name,entity,entity_id,action,before,after) values
  (t,u,un,elena,'Elena Varas Sepulveda','person',may,'create',null,'{"nombre":"Mayoriano Varas","relacion":"padre de Elena","fuente":"acta de matrimonio, Curicó 1885, partida 2955"}'::jsonb),
  (t,u,un,elena,'Elena Varas Sepulveda','person',jos,'create',null,'{"nombre":"Josefa Sepúlveda","relacion":"madre de Elena","fuente":"acta de matrimonio, Curicó 1885, partida 2955"}'::jsonb);

 insert into sources(tree_id,title,url) values (t,'Información matrimonial de Juan de Dios Ruz y María Martínez, San José de Curicó, 12 jul 1890 (foto subida a Tareas)',null) returning id into s_jd;
 insert into citations(source_id,event_id,page,transcription) values (s_jd,ev_mar_jd,'Parroquia San José de Curicó, información nº 265, 12 de julio de 1890','Juan de Dios Ruz, hijo lejítimo de Fermín Ruz i de Juana (apellido poco legible); María Martínez, soltera, hija lejítima de Juan Martínez i de Francisca Ruz. La edad de Juan de Dios no se lee en la foto.');
 insert into change_log(tree_id,user_id,user_name,person_id,person_name,entity,entity_id,action,before,after) values
  (t,u,un,'39fe1013-9ac3-44c7-8c41-e1906e3d8fef','Juan de Dios Ruz Ibarra','event',ev_mar_jd,'update',null,'{"cita":"Información matrimonial, Curicó, 12 jul 1890, nº 265: padres de Juan de Dios (Fermín Ruz y Juana) y de María (Juan Martínez y Francisca Ruz)"}'::jsonb);
end $$;
`;

async function main() {
  const pool = getPool();
  const client = await pool.connect();
  try {
    const { rows } = await client.query("select count(*)::int n from sources where title like '%foto subida a Tareas%'");
    if (rows[0].n > 0) {
      console.log("Ya está cargado (hay fuentes «foto subida a Tareas»). No hago nada.");
      return;
    }
    await client.query("begin");
    await client.query(SQL);
    const chk = await client.query(
      "select (select count(*) from person_names where display_name in ('Mayoriano Varas','Josefa Sepúlveda'))::int padres, (select count(*) from events where person_id='43c9927e-9d34-441b-bec1-408fd316b484' and event_type='BAPM')::int bapm, (select count(*) from sources where title like '%foto subida a Tareas%')::int fuentes",
    );
    console.log("Resultado dentro de la transacción:", chk.rows[0]);
    if (APPLY) {
      await client.query("commit");
      console.log("Listo: escrito.");
    } else {
      await client.query("rollback");
      console.log("Prueba terminada: no se escribió nada. Para escribir: npm run db:cargar-fotos-18-nov -- --apply");
    }
  } catch (e) {
    await client.query("rollback").catch(() => {});
    console.error("Error, se deshizo todo:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}
main();
