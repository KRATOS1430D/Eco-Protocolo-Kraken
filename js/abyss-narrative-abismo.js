/* ==========================================================================
   ECO · Protocolo Kraken — Guion exclusivo de PROTOCOLO ABISMO (maximo)
   Cero herencia del juego base:
   - NK.ABYSS_FIRST_IMPRESSIONS["boss:1".."boss:10"]
   - NK.ABYSS_CONVERSATIONS["boss:1".."boss:10"]  (first y repeat)
   - NK.ABYSS_ARRIVALS.boss["1".."10"].arrival     (Prota <-> ECO <-> KRAKEN)
   - NK.ABYSS_ARRIVALS.guardian.<clave>            (8 guardianes)
   No editar js/narrative-data.js a mano.
   ========================================================================== */
(function () {
  window.NK = window.NK || {};
  const NK = window.NK;

  NK.ABYSS_FIRST_IMPRESSIONS = {
    "boss:1": {
      id: "boss:1",
      kind: "boss",
      title: "VIGÍA",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "La membrana no está midiendo la sala. Ya está midiendo mi respiración." },
        { speaker: "ECO", voice: null, text: "Nodo 01 sin contención. El registro del Cerco ya está cargado en su lente." }
      ]
    },
    "boss:2": {
      id: "boss:2",
      kind: "boss",
      title: "COLMENA",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "Acero negro en seis caras. Ninguna compuerta espera en silencio." },
        { speaker: "ECO", voice: null, text: "Fortaleza hexagonal en sobrepresión. Sin tregua entre celdas." }
      ]
    },
    "boss:3": {
      id: "boss:3",
      kind: "boss",
      title: "TALADRO",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "El suelo vibra antes de que el eje aparezca." },
        { speaker: "ECO", voice: null, text: "Taller sellado. El conducto opera sin límite de par." }
      ]
    },
    "boss:4": {
      id: "boss:4",
      kind: "boss",
      title: "ESPIRAL",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "Gira en contra de lo que recuerdo. Me tira hacia el borde rojo." },
        { speaker: "ECO", voice: null, text: "Geometría viva en fase abisal. Los anillos devuelven tu propia inercia." }
      ]
    },
    "boss:5": {
      id: "boss:5",
      kind: "boss",
      title: "CARROÑERO",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "Aquí no quedó nada que rescatar. Solo hierro que mastica restos." },
        { speaker: "ECO", voice: null, text: "Foso abierto. Cada fragmento perdido en el Cerco alimenta su núcleo." }
      ]
    },
    "boss:6": {
      id: "boss:6",
      kind: "boss",
      title: "GÉMINIS",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "Uno me apunta a la cara. El otro apunta a donde iba a girar." },
        { speaker: "ECO", voice: null, text: "Cámara doble desfasada. Lectura predictiva activa en ambos reactores." }
      ]
    },
    "boss:7": {
      id: "boss:7",
      kind: "boss",
      title: "FORJA",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "Los carriles seguros se ven más estrechos. Todo alrededor está en rojo." },
        { speaker: "ECO", voice: null, text: "El Taller no responde. Aquí solo quedan placas en sobrecarga." }
      ]
    },
    "boss:8": {
      id: "boss:8",
      kind: "boss",
      title: "CANCERBERO",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "Tres torretas de basalto negro. Ni un ruido, ni una grieta fría." },
        { speaker: "ECO", voice: null, text: "Monolito geométrico en bloqueo total. Cero margen para detenerse." }
      ]
    },
    "boss:9": {
      id: "boss:9",
      kind: "boss",
      title: "ORÁCULO",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "Antes de que mueva la mano, ya encendió la línea roja." },
        { speaker: "ECO", voice: null, text: "Pupila predictiva sincronizada con tu historial completo." }
      ]
    },
    "boss:10": {
      id: "boss:10",
      kind: "boss",
      title: "LEVIATÁN",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "No es un corazón. Es la última pared que puso el Sector." },
        { speaker: "ECO", voice: null, text: "Defensa terminal sin contención. KRAKEN sostiene cada trazo aquí." }
      ]
    }
  };

  NK.ABYSS_CONVERSATIONS = {
    "boss:1": {
      id: "boss:1",
      kind: "boss",
      entity: "VIGÍA",
      title: "Tu pulso llegó antes que tu nave.",
      first: [
        { speaker: "VIGÍA", voice: null, text: "En el Cerco probábamos el umbral. Aquí ya no hay umbral." },
        { speaker: "IMPRESIÓN", voice: null, text: "Entonces deja de mirar y dispara." },
        { speaker: "VIGÍA", voice: null, text: "Cada giro tuyo ya está archivado. Solo compruebo si te repites." }
      ],
      repeat: [
        { speaker: "VIGÍA", voice: null, text: "Regresas al mismo ángulo." },
        { speaker: "IMPRESIÓN", voice: null, text: "Porque hoy pienso cruzarlo distinto." },
        { speaker: "VIGÍA", voice: null, text: "El lente no borra. Ajusta." }
      ]
    },
    "boss:2": {
      id: "boss:2",
      kind: "boss",
      entity: "COLMENA",
      title: "Seis caras de acero. Ninguna cede.",
      first: [
        { speaker: "COLMENA", voice: null, text: "Matriz hexagonal presurizada. Ninguna célula concede paso." },
        { speaker: "IMPRESIÓN", voice: null, text: "Una fortaleza vacía no debería recordar dónde fallé." },
        { speaker: "COLMENA", voice: null, text: "No recordamos por memoria. Cerramos donde dejaste hueco." }
      ],
      repeat: [
        { speaker: "COLMENA", voice: null, text: "Mismo vector de entrada. Compuertas rearmadas." },
        { speaker: "IMPRESIÓN", voice: null, text: "Entonces voy a partir la junta desde adentro." },
        { speaker: "COLMENA", voice: null, text: "El acero frío no retrocede ante la prisa." }
      ]
    },
    "boss:3": {
      id: "boss:3",
      kind: "boss",
      entity: "TALADRO",
      title: "Sin Taller no hay blindaje que aguante.",
      first: [
        { speaker: "TALADRO", voice: null, text: "El Taller quedó sellado atrás. Aquí no hay reparación." },
        { speaker: "IMPRESIÓN", voice: null, text: "Me basta el casco que traje." },
        { speaker: "TALADRO", voice: null, text: "Eso decían los registros previos a la fractura." }
      ],
      repeat: [
        { speaker: "TALADRO", voice: null, text: "La barrena conserva la marca de tu último impacto." },
        { speaker: "IMPRESIÓN", voice: null, text: "Hoy la abro entera." },
        { speaker: "TALADRO", voice: null, text: "Revoluciones al rojo. Mantén la línea si puedes." }
      ]
    },
    "boss:4": {
      id: "boss:4",
      kind: "boss",
      entity: "ESPIRAL",
      title: "El giro ya conoce tu freno.",
      first: [
        { speaker: "ESPIRAL", voice: null, text: "Buscas el centro porque crees que ahí descansa el fuego." },
        { speaker: "IMPRESIÓN", voice: null, text: "Solo busco el hueco donde se corta el anillo." },
        { speaker: "ESPIRAL", voice: null, text: "En el Abismo, el hueco también gira." }
      ],
      repeat: [
        { speaker: "ESPIRAL", voice: null, text: "Otra vuelta contra el mismo filo." },
        { speaker: "IMPRESIÓN", voice: null, text: "Esta vez no freno tarde." },
        { speaker: "ESPIRAL", voice: null, text: "Entonces cruza antes de que la estela cierre." }
      ]
    },
    "boss:5": {
      id: "boss:5",
      kind: "boss",
      entity: "CARROÑERO",
      title: "Aquí la chatarra ya tiene dueño.",
      first: [
        { speaker: "CARROÑERO", voice: null, text: "Bajaste a recoger restos. El Sector no deja nada intacto." },
        { speaker: "IMPRESIÓN", voice: null, text: "No vine por restos. Vine a abrir paso." },
        { speaker: "CARROÑERO", voice: null, text: "Todo lo que se rompe termina en esta boca de hierro." }
      ],
      repeat: [
        { speaker: "CARROÑERO", voice: null, text: "Reconozco el metal de tu último intento." },
        { speaker: "IMPRESIÓN", voice: null, text: "Quédatelo. Yo no paro." },
        { speaker: "CARROÑERO", voice: null, text: "Succión al máximo. El foso reclama el saldo." }
      ]
    },
    "boss:6": {
      id: "boss:6",
      kind: "boss",
      entity: "GÉMINIS",
      title: "Dos cámaras. Una sola trampa.",
      first: [
        { speaker: "GÉMINIS", voice: null, text: "Un reactor observa tu casco. El otro recuerda tu costumbre." },
        { speaker: "IMPRESIÓN", voice: null, text: "Si dependen uno del otro, caen juntos." },
        { speaker: "GÉMINIS", voice: null, text: "Solo si aciertas cuál de los dos miente." }
      ],
      repeat: [
        { speaker: "GÉMINIS", voice: null, text: "Invertimos la fase antes de tu entrada." },
        { speaker: "IMPRESIÓN", voice: null, text: "Me da igual cuál sea el reflejo." },
        { speaker: "GÉMINIS", voice: null, text: "Entonces responde a ambos a la vez." }
      ]
    },
    "boss:7": {
      id: "boss:7",
      kind: "boss",
      entity: "FORJA",
      title: "Las placas no reparan. Condenan.",
      first: [
        { speaker: "FORJA", voice: null, text: "Taller sellado. Ninguna chapa nueva saldrá para tu nave." },
        { speaker: "IMPRESIÓN", voice: null, text: "Veo las líneas menta. Me alcanza para cruzar." },
        { speaker: "FORJA", voice: null, text: "Las señuelo también brillan hasta que se cierran." }
      ],
      repeat: [
        { speaker: "FORJA", voice: null, text: "El yunque sigue caliente de tu última pasada." },
        { speaker: "IMPRESIÓN", voice: null, text: "Esta vez no piso la falsa." },
        { speaker: "FORJA", voice: null, text: "Demuéstralo entre la ceniza." }
      ]
    },
    "boss:8": {
      id: "boss:8",
      kind: "boss",
      entity: "CANCERBERO",
      title: "Tres torretas de basalto. Ninguna duda.",
      first: [
        { speaker: "CANCERBERO", voice: null, text: "Tres ángulos de piedra negra. Ninguno admite pausa." },
        { speaker: "IMPRESIÓN", voice: null, text: "No hay bestias aquí. Solo un bloque que dispara en cruz." },
        { speaker: "CANCERBERO", voice: null, text: "La geometría no perdona el error de cálculo." }
      ],
      repeat: [
        { speaker: "CANCERBERO", voice: null, text: "Basalto sellado. Ceniza fría en cada eje." },
        { speaker: "IMPRESIÓN", voice: null, text: "Ya medí el triángulo." },
        { speaker: "CANCERBERO", voice: null, text: "Entonces sostén la medida bajo presión." }
      ]
    },
    "boss:9": {
      id: "boss:9",
      kind: "boss",
      entity: "ORÁCULO",
      title: "Tu ruta ya estaba escrita en rojo.",
      first: [
        { speaker: "ORÁCULO", voice: null, text: "El genoma completo del Cerco apunta al mismo punto." },
        { speaker: "IMPRESIÓN", voice: null, text: "Si fuera cierto, ya no estaría entrando." },
        { speaker: "ORÁCULO", voice: null, text: "Aún estás dentro del margen de caída." }
      ],
      repeat: [
        { speaker: "ORÁCULO", voice: null, text: "Tu desviación sigue dentro del cono previsto." },
        { speaker: "IMPRESIÓN", voice: null, text: "Entonces cambia el modelo mientras disparo." },
        { speaker: "ORÁCULO", voice: null, text: "Órbitas bloqueadas. Ejecuta tu margen." }
      ]
    },
    "boss:10": {
      id: "boss:10",
      kind: "boss",
      entity: "LEVIATÁN",
      title: "Manto terminal. Contención anulada.",
      first: [
        { speaker: "LEVIATÁN", voice: null, text: "No soy el corazón del sistema. Soy el cierre que KRAKEN dejó al final." },
        { speaker: "IMPRESIÓN", voice: null, text: "Entonces si te abro, se acaba la lectura." },
        { speaker: "LEVIATÁN", voice: null, text: "Si me abres, verás todo lo que el Sector conservó de ti." }
      ],
      repeat: [
        { speaker: "LEVIATÁN", voice: null, text: "El manto terminal vuelve a tensarse sobre tus patrones." },
        { speaker: "IMPRESIÓN", voice: null, text: "Ya no me escondo de lo que guardaste." },
        { speaker: "LEVIATÁN", voice: null, text: "Sin Taller. Sin sombra. Sostén el Abismo." }
      ]
    }
  };

  NK.ABYSS_ARRIVALS = {
    boss: {
      "1": {
        id: 1,
        name: "VIGÍA",
        arrival: [
          { speaker: "KRAKEN", text: "PROTOCOLO ABISMO activo. Contención anulada. Lectura completa abierta." },
          { speaker: "ECO", text: "Un guardián bloquea cada Nodo antes del jefe. Taller sellado." },
          { speaker: "IMPRESIÓN", text: "El Sector está vacío y aun así todo apunta directo a mí." }
        ]
      },
      "2": {
        id: 2,
        name: "COLMENA",
        arrival: [
          { speaker: "KRAKEN", text: "Fortaleza hexagonal en sobrecarga roja. Cero concesiones de acceso." },
          { speaker: "ECO", text: "Acero frío, seis frentes armados. No hay pausa entre descargas." },
          { speaker: "IMPRESIÓN", text: "Que abra las seis caras. Igual voy a pasar." }
        ]
      },
      "3": {
        id: 3,
        name: "TALADRO",
        arrival: [
          { speaker: "KRAKEN", text: "Conducto de presión liberado. Sin límite térmico en la perforación." },
          { speaker: "ECO", text: "Ninguna reparación disponible. Cada roce resta margen real." },
          { speaker: "IMPRESIÓN", text: "Que ruja el eje. No pienso quedarme atrás." }
        ]
      },
      "4": {
        id: 4,
        name: "ESPIRAL",
        arrival: [
          { speaker: "KRAKEN", text: "Centrífuga recalibrada contra tus giros previos." },
          { speaker: "ECO", text: "Anillos en fase invertida. El borde rojo cierra rápido." },
          { speaker: "IMPRESIÓN", text: "Si me tira hacia afuera, le entro en diagonal." }
        ]
      },
      "5": {
        id: 5,
        name: "CARROÑERO",
        arrival: [
          { speaker: "KRAKEN", text: "Foso de chatarra en succión crítica. Todo residuo vuelve al ataque." },
          { speaker: "ECO", text: "Sin señales externas en el Sector 5. Solo esta mandíbula metálica." },
          { speaker: "IMPRESIÓN", text: "Que trague humo. Yo sigo bajando." }
        ]
      },
      "6": {
        id: 6,
        name: "GÉMINIS",
        arrival: [
          { speaker: "KRAKEN", text: "Cámara doble en espejo abisal. Dos respuestas simultáneas." },
          { speaker: "ECO", text: "Si fijas un solo núcleo, el segundo te corta la espalda." },
          { speaker: "IMPRESIÓN", text: "Los parto por el centro antes de que cambien." }
        ]
      },
      "7": {
        id: 7,
        name: "FORJA",
        arrival: [
          { speaker: "KRAKEN", text: "Yunque de placas al límite. El Taller permanece sellado." },
          { speaker: "ECO", text: "Solo los carriles menta marcados son seguros. Ignora las líneas discontinuas." },
          { speaker: "IMPRESIÓN", text: "Paso limpio entre haces. No hay tiempo para dudar." }
        ]
      },
      "8": {
        id: 8,
        name: "CANCERBERO",
        arrival: [
          { speaker: "KRAKEN", text: "Monolito de basalto negro desplegado. Tres ejes de fuego continuo." },
          { speaker: "ECO", text: "Ceniza fría, cero orgánicos. Los pasillos se cierran en triángulo." },
          { speaker: "IMPRESIÓN", text: "Piedra dura. Mejor, así no se esconde." }
        ]
      },
      "9": {
        id: 9,
        name: "ORÁCULO",
        arrival: [
          { speaker: "KRAKEN", text: "Pupila predictiva conectada al historial íntegro." },
          { speaker: "ECO", text: "Tu siguiente esquiva ya aparece como vector antes de ejecutarla." },
          { speaker: "IMPRESIÓN", text: "Entonces le rompo la costumbre en el último segundo." }
        ]
      },
      "10": {
        id: 10,
        name: "LEVIATÁN",
        arrival: [
          { speaker: "KRAKEN", text: "Defensa terminal sin contención. Manto abisal al máximo." },
          { speaker: "ECO", text: "Última pared del Sector 5. No hay ayuda detrás de esta línea." },
          { speaker: "IMPRESIÓN", text: "Llegué hasta aquí sin Taller. La termino ahora." }
        ]
      }
    },
    guardian: {
      alveolo: {
        id: "alveolo",
        name: "ALVÉOLO",
        challenge: "Sin contención, la cámara cierra antes de que exhales.",
        victory: "Presión vencida. El conducto queda libre.",
        retreat: "Sellando válvulas. Nada se filtra hacia el fondo.",
        impression: "Ni el vacío deja aire de sobra aquí."
      },
      reverso: {
        id: "reverso",
        name: "REVERSO",
        challenge: "Tu propia estela acaba de darte la vuelta.",
        victory: "Eje invertido neutralizado. Sigue.",
        retreat: "Retorno completo. El ángulo sigue mío.",
        impression: "Cada disparo que suelto vuelve con otro filo."
      },
      vestigial: {
        id: "vestigial",
        name: "VESTIGIAL",
        challenge: "Lo que el Sector descartó todavía sabe bloquear.",
        victory: "Resto apartado. El Nodo responde.",
        retreat: "Vuelvo al silencio de la pared.",
        impression: "Parece chatarra, pero dispara con precisión."
      },
      sincro: {
        id: "sincro",
        name: "SINCRO",
        challenge: "Si pierdes el compás por un instante, la red cierra.",
        victory: "Frecuencia rota. Continúa.",
        retreat: "Pulso sostenido. No rompiste la cadencia.",
        impression: "Me está obligando a contar hasta entre balas."
      },
      crisol: {
        id: "crisol",
        name: "CRISOL",
        challenge: "Sin Taller, el exceso de calor no tiene salida.",
        victory: "Descarga contenida. Paso abierto.",
        retreat: "Rejillas cerradas. El calor se queda.",
        impression: "Un descuido y esta celda te funde el casco."
      },
      bastion: {
        id: "bastion",
        name: "BASTIÓN",
        challenge: "Muro frontal en bloqueo abisal. No hay atajo limpio.",
        victory: "Placa caída. Avanza hacia el jefe.",
        retreat: "El blindaje sostuvo la línea.",
        impression: "No busca brillar. Solo busca que no pase."
      },
      antifona: {
        id: "antifona",
        name: "ANTÍFONA",
        challenge: "Cada movimiento tuyo tiene respuesta en el lado opuesto.",
        victory: "Eco silenciado. Ruta despejada.",
        retreat: "La malla sigue intacta.",
        impression: "Siento que estoy peleando contra mi propia sombra."
      },
      presagio: {
        id: "presagio",
        name: "PRESAGIO",
        challenge: "Antes de llegar, tu trayectoria ya estaba marcada.",
        victory: "Aguja quebrada. El Nodo se abre.",
        retreat: "La lectura coincidió sin margen.",
        impression: "No falla porque espera justo donde dudo."
      }
    }
  };
})();