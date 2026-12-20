/*
 * DATOS QUE HAY QUE ACTUALIZAR A MANO
 * ----------------------------------
 * Monotributo: ARCA actualiza topes y cuotas dos veces por año (febrero y agosto).
 * Cuando cambie, reemplazar la tabla de abajo con los valores de:
 *   https://www.arca.gob.ar/monotributo/categorias.asp
 * y actualizar vigenteDesde y revisarDespuesDe. Después correr:  node build.cjs
 *
 * Valores cargados: vigentes desde el 1/8/2026 (ARCA; coinciden con Hacé Cuentas).
 */
(function (root) {
  var datos = {
    monotributo: {
      vigenteDesde: '2026-08-01',
      // Pasada esta fecha el sitio muestra un aviso de "valores posiblemente desactualizados".
      revisarDespuesDe: '2027-02-10',
      fuente: 'https://www.arca.gob.ar/monotributo/categorias.asp',
      categorias: [
        { c: 'A', tope: 12009410.45,  servicios: 49527.18,   bienes: 49527.18 },
        { c: 'B', tope: 17595182.74,  servicios: 56379.08,   bienes: 56379.08 },
        { c: 'C', tope: 24670494.31,  servicios: 66020.12,   bienes: 64530.58 },
        { c: 'D', tope: 30628651.43,  servicios: 84612.93,   bienes: 82564.81 },
        { c: 'E', tope: 36028231.33,  servicios: 119811.45,  bienes: 108267.51 },
        { c: 'F', tope: 45151659.41,  servicios: 150784.21,  bienes: 129930.65 },
        { c: 'G', tope: 53995798.87,  servicios: 230312.94,  bienes: 158815.05 },
        { c: 'H', tope: 81924660.37,  servicios: 522706.68,  bienes: 317895.01 },
        { c: 'I', tope: 91699761.90,  servicios: 963747.86,  bienes: 474992.78 },
        { c: 'J', tope: 105012519.20, servicios: 1167299.76, bienes: 580793.69 },
        { c: 'K', tope: 126610838.75, servicios: 1614446.04, bienes: 702103.24 }
      ]
    },
    // Aportes del trabajador en relación de dependencia (porcentaje sobre el bruto).
    aportes: { jubilacion: 0.11, pami: 0.03, obraSocial: 0.03 }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = datos;
  else root.DM_DATOS = datos;
})(typeof window !== 'undefined' ? window : globalThis);
