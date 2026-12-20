/* Fórmulas puras (sin DOM) para poder probarlas con Node. */
(function (root) {
  'use strict';
  var D = (typeof module !== 'undefined' && module.exports) ? require('./datos.js') : root.DM_DATOS;

  /* ---------- Lectura y formato de números (convención argentina) ---------- */

  // "1.500.000,50" -> 1500000.5 ; "1500000" -> 1500000 ; "$ 2.000" -> 2000
  function parseARS(v) {
    if (v === null || v === undefined) return NaN;
    var s = String(v).replace(/[\s$]/g, '');
    if (s === '') return NaN;
    if (s.indexOf(',') !== -1) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    var n = Number(s);
    return isFinite(n) ? n : NaN;
  }

  // Porcentajes: "2,5" o "2.5" o "2,5%" -> 2.5 (sin separador de miles)
  function parsePct(v) {
    if (v === null || v === undefined) return NaN;
    var s = String(v).replace(/[\s%]/g, '').replace(',', '.');
    if (s === '') return NaN;
    var n = Number(s);
    return isFinite(n) ? n : NaN;
  }

  function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }

  var nf = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function fmtARS(n) { return nf.format(n); }

  var pf = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  function fmtPct(n) { return pf.format(n) + '%'; }

  /* ---------- Monotributo ---------- */

  // actividad: 'servicios' | 'bienes'. ingresos: facturación anual (últimos 12 meses).
  function categoriaMonotributo(ingresos, actividad) {
    var cats = D.monotributo.categorias;
    if (!(ingresos > 0)) return null;
    var act = actividad === 'bienes' ? 'bienes' : 'servicios';
    for (var i = 0; i < cats.length; i++) {
      if (ingresos <= cats[i].tope) {
        return {
          excede: false,
          c: cats[i].c,
          tope: cats[i].tope,
          cuota: cats[i][act],
          cuotaAnual: round2(cats[i][act] * 12),
          margen: round2(cats[i].tope - ingresos),
          uso: ingresos / cats[i].tope,
          actividad: act
        };
      }
    }
    var k = cats[cats.length - 1];
    return { excede: true, tope: k.tope, exceso: round2(ingresos - k.tope), actividad: act };
  }

  /* ---------- Aguinaldo (SAC) ---------- */

  function esBisiesto(a) { return (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0; }

  function diasSemestre(sem, anio) {
    if (sem === 1) return esBisiesto(anio) ? 182 : 181; // 1/1 al 30/6
    return 184;                                          // 1/7 al 31/12
  }

  // ingreso: 'YYYY-MM-DD' o '' (si trabajó todo el semestre)
  function aguinaldo(o) {
    var sem = o.sem === 1 ? 1 : 2;
    var anio = o.anio;
    var total = diasSemestre(sem, anio);
    var inicio = Date.UTC(anio, sem === 1 ? 0 : 6, 1);
    var fin = sem === 1 ? Date.UTC(anio, 5, 30) : Date.UTC(anio, 11, 31);
    var dias = total;
    if (o.ingreso) {
      var p = o.ingreso.split('-');
      var t = Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
      if (isFinite(t)) {
        if (t > fin) dias = 0;
        else if (t > inicio) dias = Math.round((fin - t) / 86400000) + 1;
      }
    }
    var bruto = round2((o.mejor / 2) * (dias / total));
    var tasa = D.aportes.jubilacion + D.aportes.pami + D.aportes.obraSocial;
    var desc = round2(bruto * tasa);
    return { bruto: bruto, descuentos: desc, neto: round2(bruto - desc), dias: dias, diasSemestre: total, tasa: tasa };
  }

  /* ---------- Sueldo neto ---------- */

  // sind: cuota sindical como fracción (0.02 = 2%)
  function sueldoNeto(bruto, sind) {
    sind = sind || 0;
    var a = D.aportes;
    var j = round2(bruto * a.jubilacion);
    var p = round2(bruto * a.pami);
    var o = round2(bruto * a.obraSocial);
    var s = round2(bruto * sind);
    var tot = round2(j + p + o + s);
    return { bruto: bruto, jubilacion: j, pami: p, obraSocial: o, sindicato: s, descuentos: tot, neto: round2(bruto - tot) };
  }

  function brutoDesdeNeto(neto, sind) {
    sind = sind || 0;
    var a = D.aportes;
    var f = 1 - (a.jubilacion + a.pami + a.obraSocial + sind);
    return f > 0 ? round2(neto / f) : NaN;
  }

  /* ---------- Ajuste de alquiler ---------- */

  function resultadoAjuste(monto, pct) {
    var nuevo = round2(monto * (1 + pct / 100));
    return { nuevo: nuevo, aumento: round2(nuevo - monto), pct: pct };
  }
  function ajustePorcentaje(monto, pct) { return resultadoAjuste(monto, pct); }
  function ajustePorIndice(monto, ini, fin) { return resultadoAjuste(monto, (fin / ini - 1) * 100); }
  // variaciones mensuales en %, se componen: (1+v1)(1+v2)...
  function ajusteCompuesto(monto, lista) {
    var f = 1;
    for (var i = 0; i < lista.length; i++) f *= (1 + lista[i] / 100);
    return resultadoAjuste(monto, (f - 1) * 100);
  }

  var API = {
    parseARS: parseARS, parsePct: parsePct, round2: round2, fmtARS: fmtARS, fmtPct: fmtPct,
    categoriaMonotributo: categoriaMonotributo,
    diasSemestre: diasSemestre, aguinaldo: aguinaldo,
    sueldoNeto: sueldoNeto, brutoDesdeNeto: brutoDesdeNeto,
    ajustePorcentaje: ajustePorcentaje, ajustePorIndice: ajustePorIndice, ajusteCompuesto: ajusteCompuesto
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.DM = API;
})(typeof window !== 'undefined' ? window : globalThis);
