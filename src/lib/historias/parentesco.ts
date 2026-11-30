import { kinshipPhrase, type GraphPerson } from "../lineage";

/**
 * El parentesco de quien lee con esta persona, en minúscula para ir dentro de una frase ("tu bisabuela, por parte
 * de tu mamá"). Siempre desde quien lee; si no hay un lazo claro, null: no se dice.
 */
export function parentescoCon(selfId: string | null, personId: string, people: GraphPerson[]): string | null {
  if (!selfId || selfId === personId) return null;
  const kin = kinshipPhrase(selfId, personId, people);
  if (!kin || /^pariente/i.test(kin.label)) return null;
  return kin.label.charAt(0).toLowerCase() + kin.label.slice(1);
}
