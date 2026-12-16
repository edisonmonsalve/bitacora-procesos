/* =========================================================================
   config.js — Constantes, catálogos, reglas y supuestos del sistema.
   Sin dependencias. Se carga antes que utils.js y analytics.js.
   ========================================================================= */
(function (global) {
  'use strict';

  var CATEGORIAS = [
    {
      id: 'reuniones',
      nombre: 'Reuniones, capacitación y traslados',
      corto: 'Reuniones',
      potencial: 'Bajo',
      pctAhorro: 0,
      esfuerzo: 95,
      color: '#94a3b8',
      regex: '\\b(reunion|reuniones|capacitacion|pausa activa|desplazamiento|traslado|induccion|socializacion|comite)\\b'
    },
    {
      id: 'cuadre',
      nombre: 'Cuadre de caja, planillas y conciliación de pagos',
      corto: 'Cuadre y planillas',
      potencial: 'Alto',
      pctAhorro: 35,
      esfuerzo: 55,
      color: '#0d9488',
      regex: '\\b(cuadre|planilla|planillas|consignacion|consignaciones|conciliacion|arqueo|comprobante|comprobantes)\\b'
    },
    {
      id: 'descarga',
      nombre: 'Descarga y consolidación de reportes',
      corto: 'Descarga y consolidación',
      potencial: 'Alto',
      pctAhorro: 50,
      esfuerzo: 45,
      color: '#2563eb',
      regex: '\\b(descarg\\w*|consolid\\w*|cargue|cargar en|extraer|extraccion|cruzar|cruce)\\b'
    },
    {
      id: 'reportes',
      nombre: 'Generación y envío de reportes/informes',
      corto: 'Reportes e informes',
      potencial: 'Alto',
      pctAhorro: 60,
      esfuerzo: 35,
      color: '#16a34a',
      regex: '\\b(reporte|reportes|informe|informes|indicador|indicadores|tabular|tabulacion|cierre del dia|produccion consolidada)\\b'
    },
    {
      id: 'cotizacion',
      nombre: 'Cotización, facturación y liquidación de nómina',
      corto: 'Cotización y nómina',
      potencial: 'Alto',
      pctAhorro: 30,
      esfuerzo: 50,
      color: '#d97706',
      regex: '\\b(cotiz\\w*|factura|facturas|facturacion|presupuesto|liquidacion|liquidar|nomina|prenomina|novedades de)\\b'
    },
    {
      id: 'digitacion',
      nombre: 'Digitación, transcripción y registro de datos',
      corto: 'Digitación y registro',
      potencial: 'Alto',
      pctAhorro: 40,
      esfuerzo: 40,
      color: '#7c3aed',
      regex: '\\b(digita\\w*|transcrib\\w*|transcrip\\w*|registro|registros|registrar|ingreso de|ingresar|diligenci\\w*|creacion de|crear|actualizacion|actualizar|alimentar|bitacora)\\b'
    },
    {
      id: 'impresion',
      nombre: 'Impresión y organización de documentos/archivo',
      corto: 'Impresión y archivo',
      potencial: 'Medio',
      pctAhorro: 25,
      esfuerzo: 45,
      color: '#db2777',
      regex: '\\b(impresion|imprimir|escane\\w*|archivo fisico|archivar|carpeta|carpetas|radicar|radicacion)\\b'
    },
    {
      id: 'asignacion',
      nombre: 'Asignación y programación de órdenes/rutas',
      corto: 'Asignación y programación',
      potencial: 'Medio',
      pctAhorro: 20,
      esfuerzo: 65,
      color: '#0891b2',
      regex: '\\b(asignacion|asignar|programacion|programar|routing|reasign\\w*)\\b'
    },
    {
      id: 'llamadas',
      nombre: 'Atención de llamadas y consultas (gestores/usuarios/técnicos)',
      corto: 'Llamadas y consultas',
      potencial: 'Medio',
      pctAhorro: 15,
      esfuerzo: 70,
      color: '#ea580c',
      regex: '\\b(llamad\\w*|atencion|atender|consulta|consultas|pqr)\\b'
    },
    {
      id: 'correo',
      nombre: 'Revisión de correo y comunicaciones',
      corto: 'Correo y comunicaciones',
      potencial: 'Medio',
      pctAhorro: 10,
      esfuerzo: 20,
      color: '#64748b',
      regex: '\\b(correo|correos|e mail|email|wasap|whatsapp|mensaje|mensajes|notificacion|notificar|comunicado)\\b'
    },
    {
      id: 'auditoria',
      nombre: 'Auditoría, verificación y control de calidad',
      corto: 'Auditoría y control',
      potencial: 'Medio',
      pctAhorro: 15,
      esfuerzo: 55,
      color: '#4f46e5',
      regex: '\\b(auditor\\w*|verificacion|verificar|validacion|validar|revision|revisar|control|legalizacion|inconsisten\\w*|seguimiento|monitoreo)\\b'
    },
    {
      id: 'analisis',
      nombre: 'Análisis y gestión operativa (juicio experto)',
      corto: 'Análisis y gestión',
      potencial: 'Bajo',
      pctAhorro: 5,
      esfuerzo: 80,
      color: '#8b5cf6',
      regex: '\\b(analis\\w*|analiz\\w*|gestion|gestionar|planeacion|estrateg\\w*|supervis\\w*|coordin\\w*|desarroll\\w*|apoyo|solicitud|solicitudes|requerimiento|requerimientos|visita|visitas|inspeccion|campo)\\b'
    },
    {
      id: 'otros',
      nombre: 'Otros / sin clasificar',
      corto: 'Otros',
      potencial: 'Bajo',
      pctAhorro: 0,
      esfuerzo: 90,
      color: '#cbd5e1',
      regex: null
    }
  ];

  var ACCION_FALLBACK = {
    'digitar': 'digitacion',
    'transcribir': 'digitacion',
    'tabular': 'digitacion',
    'extraer': 'descarga',
    'descargar': 'descarga',
    'informar': 'reportes',
    'enviar': 'reportes',
    'redactar': 'reportes',
    'cotizar': 'cotizacion',
    'llamar': 'llamadas',
    'asignar': 'asignacion',
    'organizar': 'asignacion',
    'reunir': 'reuniones',
    'analizar': 'analisis',
    'gestionar': 'analisis',
    'desarrollar': 'analisis',
    'estructurar': 'digitacion'
  };

  var ESTADOS = [
    { id: 'Identificado', color: '#64748b', orden: 1 },
    { id: 'En análisis', color: '#2563eb', orden: 2 },
    { id: 'Priorizado', color: '#4f46e5', orden: 3 },
    { id: 'En diseño', color: '#7c3aed', orden: 4 },
    { id: 'En desarrollo', color: '#d97706', orden: 5 },
    { id: 'En piloto', color: '#0891b2', orden: 6 },
    { id: 'En producción', color: '#16a34a', orden: 7 },
    { id: 'Cerrado', color: '#166534', orden: 8 },
    { id: 'En pausa', color: '#f59e0b', orden: 9 },
    { id: 'Descartado', color: '#dc2626', orden: 10 }
  ];

  var PRIORIDADES = ['Calculada', 'Alta', 'Media', 'Baja'];
  var ESFUERZOS = ['Bajo', 'Medio', 'Alto'];
  var COMPLEJIDADES = ['Baja', 'Media', 'Alta'];
  var FACTIBILIDADES = ['Baja', 'Media', 'Alta'];

  var POTENCIAL_COLOR = { Alto: '#dc2626', Medio: '#d97706', Bajo: '#16a34a' };
  var POTENCIAL_SCORE = { Alto: 100, Medio: 60, Bajo: 20 };
  var ESFUERZO_SCORE = { Bajo: 25, Medio: 55, Alto: 85 };

  var PRIORIZACION_DEFAULT = { impacto: 65, esfuerzo: 35 };
  var JORNADA_HORAS_MES = 168;

  var TEXTOS = {
    appNombre: 'Bitácora Procesos',
    appSubtitulo: 'Analítica y trazabilidad de mejoras',
    version: '1.0.0',
    avisoEstimacion: 'Los ahorros son estimaciones basadas en supuestos de automatización. Deben validarse con el dueño del proceso y medirse antes/después.',
    avisoCarga: 'La bitácora es autodiligenciada. La carga registrada no es una evaluación de desempeño.',
    avisoPrivacidad: 'El modo privacidad enmascara los nombres en pantalla. No reemplaza las políticas de tratamiento de datos.'
  };

  var CATEGORIA_POR_ID = {};
  CATEGORIAS.forEach(function (c) {
    CATEGORIA_POR_ID[c.id] = c;
    if (c.regex) { c.re = new RegExp(c.regex, 'i'); }
  });

  var ESTADO_POR_ID = {};
  ESTADOS.forEach(function (e) { ESTADO_POR_ID[e.id] = e; });

  global.App = global.App || {};
  global.App.config = {
    categorias: CATEGORIAS,
    categoriaPorId: CATEGORIA_POR_ID,
    accionFallback: ACCION_FALLBACK,
    estados: ESTADOS,
    estadoPorId: ESTADO_POR_ID,
    prioridades: PRIORIDADES,
    esfuerzos: ESFUERZOS,
    complejidades: COMPLEJIDADES,
    factibilidades: FACTIBILIDADES,
    potencialColor: POTENCIAL_COLOR,
    potencialScore: POTENCIAL_SCORE,
    esfuerzoScore: ESFUERZO_SCORE,
    priorizacionDefault: PRIORIZACION_DEFAULT,
    jornadaHorasMes: JORNADA_HORAS_MES,
    textos: TEXTOS
  };
})(window);
