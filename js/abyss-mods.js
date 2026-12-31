/* ============================================================
   ECO - Protocolo Kraken
   Adaptaciones Corruptas exclusivas de PROTOCOLO ABISMO (state.diff.key === 'maximo').
   Estetica obsidiana/carmesi, doble filo real (ventaja fuerte + coste real),
   cero herencia de textos base y cero dano plano al arma.
   ============================================================ */
(function (NK) {
  'use strict';

  const CATALOG = [
    {
      id: 'abismo_registro_incompleto',
      name: 'Registro Incompleto',
      corrupt: true,
      tags: ['GRAZE', 'ECO'],
      desc: 'Faltan tres páginas de tu nombre; el hueco absorbe el roce. +45% carga Pulso ECO por graze.',
      costDesc: 'Coste: Combo Meter decae 30% más rápido.',
      apply(s, lv) {
        s.grazeEcoChargeMult *= (lv >= 2 ? 1.60 : 1.45);
        s.comboDecayMult *= 1.30;
      },
    },
    {
      id: 'abismo_pieza_faltante',
      name: 'Pieza Faltante',
      corrupt: true,
      tags: ['DASH', 'GRAZE'],
      desc: 'Retiraron el amortiguador antes de imprimirte. +40 ms ventana Evasión Perfecta y +25% recarga dash.',
      costDesc: 'Coste: Escudo de Contención exige 65% de carga.',
      apply(s, lv) {
        s.perfectDodgeWindowBonus += (lv >= 2 ? 0.055 : 0.040);
        s.dashRechargeMult *= (lv >= 2 ? 1.35 : 1.25);
        s.shieldCost = Math.max(s.shieldCost, 65);
      },
    },
    {
      id: 'abismo_eco_fracturado',
      name: 'Eco Fracturado',
      corrupt: true,
      tags: ['ECO', 'FOCO'],
      desc: 'Tu señal vuelve partida, pero cubre el doble de silencio. +32% radio Purga y +1.0 s duración.',
      costDesc: 'Coste: -20% radio de limpieza del Escudo de Contención.',
      apply(s, lv) {
        s.purgeRadiusMult *= (lv >= 2 ? 1.42 : 1.32);
        s.purgeDurationBonus += (lv >= 2 ? 1.4 : 1.0);
        s.shieldClearRadiusMult *= 0.80;
      },
    },
    {
      id: 'abismo_patron_desmontado',
      name: 'Patrón Desmontado',
      corrupt: true,
      tags: ['ESCUDO', 'DASH'],
      desc: 'Quitaron el molde original; solo queda la cicatriz de rebote. +40% radio Escudo y +20% devolución en Evasión Perfecta.',
      costDesc: 'Coste: -15% radio de graze fuera de FOCO.',
      apply(s, lv) {
        s.shieldClearRadiusMult *= (lv >= 2 ? 1.55 : 1.40);
        s.perfectDodgeRefundBonus += (lv >= 2 ? 0.28 : 0.20);
        s.grazeRadiusMult *= 0.85;
      },
    },
    {
      id: 'abismo_hueco_memoria',
      name: 'Hueco de Memoria',
      corrupt: true,
      tags: ['FOCO', 'GRAZE'],
      desc: 'No recuerdas quién selló la cámara, solo el filo de la lente. +38% radio graze en FOCO y +25% transición FOCO.',
      costDesc: 'Coste: -12% velocidad de recarga del dash.',
      apply(s, lv) {
        s.focusGrazeMult *= (lv >= 2 ? 1.50 : 1.38);
        s.focusTransitionBonus += (lv >= 2 ? 0.35 : 0.25);
        s.dashRechargeMult *= 0.88;
      },
    },
    {
      id: 'abismo_sello_incompleto',
      name: 'Sello Incompleto',
      corrupt: true,
      tags: ['ESCUDO', 'ECO'],
      desc: 'El sello nació abierto; deja pasar la presión a cambio de pulso. +28% carga Pulso ECO y +0.45 s Sincronía Co-op.',
      costDesc: 'Coste: -0.5 s duración de Purga.',
      apply(s, lv) {
        s.ecoChargeMult *= (lv >= 2 ? 1.38 : 1.28);
        s.coopSyncWindowBonus += (lv >= 2 ? 0.65 : 0.45);
        s.purgeDurationBonus -= 0.5;
      },
    },
  ];

  NK.abyssMods = { CATALOG };
})(window.NK = window.NK || {});
