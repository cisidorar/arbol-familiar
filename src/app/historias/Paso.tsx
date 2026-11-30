import { ViewTransition } from "react";

// Va por fuera de toda la página: React solo anima la entrada y la salida si no hay otro elemento por encima.
// El menú, la barra del teléfono y la línea de años se quedan quietos (tienen nombre propio en globals.css).
//
// El paso de un año a otro (View Transitions de React y del navegador; los tiempos están en globals.css). Ir hacia
// atrás en el tiempo avanza por la línea de años hacia la derecha, así que lo nuevo entra por la derecha; volver,
// por la izquierda. El botón "atrás" del navegador no trae tipo: cambia sin movimiento. Sin soporte del navegador,
// todo funciona igual, sin animar.

export const ATRAS = ["historia-atras"];
export const VOLVER = ["historia-volver"];

const porTipo = { "historia-atras": "historia-atras", "historia-volver": "historia-volver", default: "none" };

export default function Paso({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={porTipo} exit={porTipo} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
