import type { Metadata } from "next";
import TreeApp from "@/components/TreeApp";
import Landing from "@/components/Landing";
import { getSessionOptional, requireSession } from "@/lib/auth/session";
import { getLinkedPersonId } from "@/lib/data/users";
import { getFamilyChartData } from "@/lib/data/tree";

// Los datos viven en Postgres y cambian con cada importación/edición:
// nunca se deben servir desde una página prerenderizada en build time.
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Quien llega sin cuenta (a veces desde un buscador) ve las historias: el título y la descripción lo dicen. Quien entró
// conserva el título del archivo.
export async function generateMetadata(): Promise<Metadata> {
  if (await getSessionOptional()) return {};
  return {
    title: "Historias de la familia Zamora Balcázar",
    description: "La vida de nuestros antepasados contada hacia atrás, con sus actas y los mapas de su época: Buin, Paine, Romeral y Curicó.",
  };
}

export default async function Home({ searchParams }: { searchParams: Promise<{ persona?: string }> }) {
  // Sin sesión se ve el Inicio abierto (las historias): no toca la base de datos, así que sigue en pie aunque esta se
  // pause. El árbol y las fichas son privados; de ahí se pasa al login.
  if (!(await getSessionOptional())) return <Landing />;
  const session = await requireSession();
  const data = await getFamilyChartData(session.treeId);
  // ?persona=<id> (viene del buscador de las otras vistas): el árbol se abre centrado en esa persona.
  const { persona } = await searchParams;
  const requested = persona && UUID.test(persona) && data.some((d) => d.id === persona) ? persona : null;
  const selfId = await getLinkedPersonId(session.user.id);
  const homeId = requested ?? selfId;
  return <TreeApp data={data} homeId={homeId} selfId={selfId} user={{ name: session.user.name, role: session.role }} />;
}
