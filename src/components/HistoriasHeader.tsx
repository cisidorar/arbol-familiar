import PublicHeader from "./PublicHeader";
import SectionHeader from "./SectionHeader";

/** El encabezado de las historias: el del archivo para quien entró, el abierto para quien no. */
export default function HistoriasHeader({ conCuenta }: { conCuenta: boolean }) {
  return conCuenta ? <SectionHeader current="historias" /> : <PublicHeader current="historias" />;
}
