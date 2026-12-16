/**
 * CONFIGURACIÓN GENERATIVA DE UNA PÁGINA (al generar el sitio)
 * Lee del encabezado del Markdown:
 *   generadores: seguidores                los generadores a medida de la página;
 *   shader-agitadas: u_a = 0.5; u_b = seguidores.actividad; u_c = ruido(0.4)
 *                                          las conexiones de una instancia de
 *                                          shader (la que dice "agitadas" entre
 *                                          comillas, en la imagen del .frag).
 * Cada conexión le da a un uniform un número fijo, una variable de un
 * generador ("generador.variable") o un generador predefinido con sus
 * parámetros ("ruido(0.4)", que crea uno propio para esa conexión).
 * Valida todo y lo devuelve para la página (ver Shaders.astro).
 */
import fs from 'node:fs';
import path from 'node:path';
import type { BloqueMimo } from '../utils/markdown';

export type Conexion =
  | { uniform: string; tipo: 'numero'; valor: number }
  | { uniform: string; tipo: 'variable'; referencia: string }
  | { uniform: string; tipo: 'predefinido'; generador: string; parametros: number[]; variable: string };

export interface ConfiguracionGenerativa {
  generadores: string[];
  instancias: Record<string, Conexion[]>;
}

const CARPETA = path.join(process.cwd(), 'src', 'generativo', 'generadores');
const disponibles = () => fs.readdirSync(CARPETA).filter((f) => f.endsWith('.ts')).map((f) => f.slice(0, -3));

export function configuracionGenerativa(datos: Record<string, string>, bloques: BloqueMimo[], origen = 'la página'): ConfiguracionGenerativa | null {
  const existentes = disponibles();
  const generadores = (datos.generadores ?? '').split(',').map((g) => g.trim()).filter(Boolean);
  for (const g of generadores) {
    if (!existentes.includes(g)) throw new Error(`${origen}: el generador "${g}" no existe (hay: ${existentes.join(', ')})`);
  }

  const instancias: Record<string, Conexion[]> = {};
  for (const [clave, texto] of Object.entries(datos)) {
    const nombre = clave.match(/^shader-([a-z][\w-]*)$/)?.[1];
    if (!nombre) continue;
    instancias[nombre] = texto.split(';').map((parte) => parte.trim()).filter(Boolean).map((parte): Conexion => {
      const m = parte.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/);
      if (!m) throw new Error(`${origen}: en shader-${nombre}, "${parte}" tiene que ser "u_nombre = valor"`);
      const [, uniform, valor] = m;
      if (/^-?\d+(\.\d+)?$/.test(valor)) return { uniform, tipo: 'numero', valor: Number(valor) };
      const llamada = valor.match(/^([a-z][\w-]*)\(([^)]*)\)$/);
      if (llamada) {
        if (!existentes.includes(llamada[1])) throw new Error(`${origen}: en shader-${nombre}, el generador "${llamada[1]}" no existe`);
        const parametros = llamada[2].split(',').map((p) => p.trim()).filter(Boolean).map(Number);
        if (parametros.some(Number.isNaN)) throw new Error(`${origen}: en shader-${nombre}, los parámetros de ${valor} tienen que ser números`);
        return { uniform, tipo: 'predefinido', generador: llamada[1], parametros, variable: 'valor' };
      }
      const referencia = valor.match(/^([a-z][\w-]*)\.([A-Za-z_]\w*)$/);
      if (referencia) {
        if (!generadores.includes(referencia[1])) {
          throw new Error(`${origen}: en shader-${nombre}, "${valor}" usa el generador "${referencia[1]}", que no está en "generadores:"`);
        }
        return { uniform, tipo: 'variable', referencia: valor };
      }
      throw new Error(`${origen}: en shader-${nombre}, no se entiende "${valor}" (un número, generador.variable o generador(parámetros))`);
    });
  }

  // Cada instancia nombrada en un shader tiene que estar en el encabezado.
  for (const bloque of bloques) {
    if (bloque.tipo === 'shader' && bloque.instancia && !instancias[bloque.instancia]) {
      throw new Error(`${origen}: el shader ${bloque.src} usa la instancia "${bloque.instancia}", pero falta "shader-${bloque.instancia}:" en el encabezado`);
    }
  }

  if (generadores.length === 0 && Object.keys(instancias).length === 0) return null;
  return { generadores, instancias };
}
