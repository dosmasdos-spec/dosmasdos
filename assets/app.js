/* Conecta los formularios con las fórmulas. Todo se calcula en el navegador: no se envía ni guarda nada. */
(function () {
  'use strict';
  var DM = window.DM;
  var D = window.DM_DATOS;

  function money(n) { return DM.fmtARS(n); }
  function row(label, value, strong) {
    return '<div class="fila' + (strong ? ' fila-fuerte' : '') + '"><span>' + label + '</span><b>' + value + '</b></div>';
  }
  function nota(texto, tipo) { return '<p class="nota' + (tipo ? ' nota-' + tipo : '') + '">' + texto + '</p>'; }

  var handlers = {
    monotributo: function (f) {
      var ing = DM.parseARS(f.elements.ingresos.value);
      if (!(ing > 0)) return '';
      if (f.elements.modo.value === 'mensual') ing = ing * 12;
      var r = DM.categoriaMonotributo(ing, f.elements.actividad.value);
      if (!r) return '';
      if (r.excede) {
        return '<div class="grande grande-alerta"><small>Superás el tope máximo</small><strong>Régimen general</strong></div>' +
          nota('Tus ingresos anuales (' + money(ing) + ') superan el tope de la categoría K (' + money(r.tope) +
            ') por ' + money(r.exceso) + '. Con ese nivel de facturación corresponde el régimen general (IVA y Ganancias). Consultá con un contador.', 'alerta');
      }
      var uso = Math.min(100, Math.round(r.uso * 1000) / 10);
      var html = '<div class="grande"><small>Te corresponde la categoría</small><strong>' + r.c + '</strong></div>' +
        row('Cuota mensual', money(r.cuota), true) +
        row('Cuota anual (x12)', money(r.cuotaAnual)) +
        row('Tope anual de tu categoría', money(r.tope)) +
        row('Te queda para facturar', money(r.margen)) +
        '<div class="barra" role="img" aria-label="Usás el ' + uso + ' por ciento del tope"><span style="width:' + uso + '%"></span></div>' +
        '<p class="barra-leyenda">Usás el ' + DM.fmtPct(uso) + ' del tope de la categoría ' + r.c + '.</p>';
      if (r.uso >= 0.9 && r.c !== 'K') {
        html += nota('Estás cerca del tope: si lo superás tenés que pasar a la categoría siguiente.', 'aviso');
      }
      html += nota('Solo se considera la facturación. ARCA también controla superficie, energía eléctrica consumida, alquileres y precio unitario máximo.');
      return html;
    },

    aguinaldo: function (f) {
      var mejor = DM.parseARS(f.elements.mejor.value);
      if (!(mejor > 0)) return '';
      var anio = parseInt(f.elements.anio.value, 10);
      if (!(anio >= 2000 && anio <= 2100)) return '';
      var r = DM.aguinaldo({
        mejor: mejor,
        sem: parseInt(f.elements.sem.value, 10),
        anio: anio,
        ingreso: f.elements.ingreso.value
      });
      if (r.dias === 0) {
        return nota('La fecha de ingreso es posterior al fin del semestre: no corresponde aguinaldo para ese período.', 'aviso');
      }
      var html = '<div class="grande"><small>Aguinaldo bruto</small><strong>' + money(r.bruto) + '</strong></div>' +
        row('Días computados', r.dias + ' de ' + r.diasSemestre) +
        row('Descuentos estimados (' + DM.fmtPct(r.tasa * 100) + ')', '− ' + money(r.descuentos)) +
        row('Aguinaldo neto estimado', money(r.neto), true);
      html += nota('El neto es una estimación: aplica jubilación, PAMI y obra social (17%). No incluye retención de Ganancias ni cuotas sindicales.');
      return html;
    },

    sueldo: function (f) {
      var monto = DM.parseARS(f.elements.monto.value);
      if (!(monto > 0)) return '';
      var sindPct = DM.parsePct(f.elements.sindicato.value);
      var sind = (isFinite(sindPct) && sindPct > 0 ? sindPct : 0) / 100;
      var bruto = monto;
      if (f.elements.modo.value === 'neto') {
        bruto = DM.brutoDesdeNeto(monto, sind);
        if (!isFinite(bruto)) return '';
      }
      var r = DM.sueldoNeto(bruto, sind);
      var etiqueta = f.elements.modo.value === 'neto' ? 'Sueldo bruto necesario' : 'Sueldo neto estimado';
      var valor = f.elements.modo.value === 'neto' ? r.bruto : r.neto;
      var html = '<div class="grande"><small>' + etiqueta + '</small><strong>' + money(valor) + '</strong></div>' +
        row('Sueldo bruto', money(r.bruto)) +
        row('Jubilación (11%)', '− ' + money(r.jubilacion)) +
        row('Ley 19.032 / PAMI (3%)', '− ' + money(r.pami)) +
        row('Obra social (3%)', '− ' + money(r.obraSocial));
      if (r.sindicato > 0) html += row('Cuota sindical (' + DM.fmtPct(sind * 100) + ')', '− ' + money(r.sindicato));
      html += row('Total de descuentos', '− ' + money(r.descuentos), true) +
        row('Sueldo neto', money(r.neto), true);
      html += nota('No incluye Ganancias de cuarta categoría ni el tope de base imponible que ANSES fija para los aportes. Tomalo como una referencia.');
      return html;
    },

    alquiler: function (f) {
      var monto = DM.parseARS(f.elements.monto.value);
      if (!(monto > 0)) return '';
      var metodo = f.elements.metodo.value;
      var r = null;
      var detalle = '';
      if (metodo === 'pct') {
        var p = DM.parsePct(f.elements.pct.value);
        if (!isFinite(p)) return '';
        r = DM.ajustePorcentaje(monto, p);
      } else if (metodo === 'indice') {
        var ini = DM.parseARS(f.elements.ini.value);
        var fin = DM.parseARS(f.elements.fin.value);
        if (!(ini > 0) || !(fin > 0)) return '';
        r = DM.ajustePorIndice(monto, ini, fin);
        detalle = row('Variación del índice', DM.fmtPct(r.pct));
      } else {
        var partes = f.elements.vars.value.split(/[;\n\s]+/).filter(function (x) { return x !== ''; });
        var lista = partes.map(DM.parsePct);
        if (!lista.length || lista.some(function (x) { return !isFinite(x); })) return '';
        r = DM.ajusteCompuesto(monto, lista);
        detalle = row('Meses cargados', String(lista.length)) + row('Variación acumulada', DM.fmtPct(Math.round(r.pct * 100) / 100));
      }
      var html = '<div class="grande"><small>Nuevo alquiler</small><strong>' + money(r.nuevo) + '</strong></div>' +
        row('Alquiler actual', money(monto)) + detalle +
        row('Aumento en pesos', money(r.aumento)) +
        row('Aumento en porcentaje', DM.fmtPct(Math.round(r.pct * 100) / 100), true);
      html += nota('El método de ajuste y su frecuencia son los que figuran en tu contrato. Esta herramienta solo aplica la cuenta.');
      return html;
    }
  };

  /* Mostrar solo los campos del método elegido (alquiler) */
  function toggleCampos(form) {
    var sel = form.elements.metodo;
    if (!sel) return;
    var actual = sel.value;
    form.querySelectorAll('[data-metodo]').forEach(function (el) {
      el.hidden = el.getAttribute('data-metodo') !== actual;
    });
  }

  document.querySelectorAll('form.calc').forEach(function (form) {
    var h = handlers[form.getAttribute('data-calc')];
    var out = form.querySelector('.resultado');
    if (!h || !out) return;

    // Valores por defecto de fecha (aguinaldo)
    if (form.getAttribute('data-calc') === 'aguinaldo') {
      var hoy = new Date();
      form.elements.anio.value = hoy.getFullYear();
      form.elements.sem.value = hoy.getMonth() >= 6 ? '2' : '1';
    }

    function run() {
      toggleCampos(form);
      var html = h(form);
      out.innerHTML = html;
      out.hidden = !html;
    }
    form.addEventListener('input', run);
    form.addEventListener('change', run);
    form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    run();
  });

  /* Aviso si los valores de monotributo pueden estar vencidos */
  var vencido = document.getElementById('aviso-vencido');
  if (vencido && D && D.monotributo) {
    if (new Date() > new Date(D.monotributo.revisarDespuesDe + 'T00:00:00')) vencido.hidden = false;
  }
})();
