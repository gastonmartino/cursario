// Los generadores disponibles: cada archivo de ./generadores/ (sin la
// extensión) es un generador con ese nombre. Se cargan solo si una página los
// usa.
import type { CrearGenerador } from './motor';

const modulos = import.meta.glob<{ default: CrearGenerador }>('./generadores/*.ts');

export async function cargarGenerador(nombre: string): Promise<CrearGenerador | null> {
  const cargar = modulos[`./generadores/${nombre}.ts`];
  return cargar ? (await cargar()).default : null;
}
