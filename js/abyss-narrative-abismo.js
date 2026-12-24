/* ==========================================================================
   ECO · Protocolo Kraken — Guion exclusivo de PROTOCOLO ABISMO (maximo)
   Cero herencia del juego base:
   - NK.ABYSS_FIRST_IMPRESSIONS["boss:1".."boss:10"]
   - NK.ABYSS_CONVERSATIONS["boss:1".."boss:10"]  (Jefe <-> IMPRESIÓN <-> ECO; first y repeat)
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
      title: "Esta lectura ya existía.",
      first: [
        { speaker: "VIGÍA", voice: null, text: "Coincidencia completa. Contención retirada." },
        { speaker: "IMPRESIÓN", voice: null, text: "Antes decías que ninguna era igual. ¿A quién me parezco ahora?" },
        { speaker: "ECO", voice: null, text: "A ti. No te detengas." }
      ],
      repeat: [
        { speaker: "VIGÍA", voice: null, text: "Coincidencia confirmada otra vez." },
        { speaker: "IMPRESIÓN", voice: null, text: "¿Puedes dejar de mirar?" },
        { speaker: "ECO", voice: null, text: "No puede. Cambia de ángulo." }
      ]
    },
    "boss:2": {
      id: "boss:2",
      kind: "boss",
      entity: "COLMENA",
      title: "El turno tenía dueña.",
      first: [
        { speaker: "COLMENA", voice: null, text: "Celda reservada identificada. Cerrando accesos." },
        { speaker: "IMPRESIÓN", voice: null, text: "Me la guardabas. ¿Ahora es una trampa?" },
        { speaker: "ECO", voice: null, text: "Sí. Busca los huecos. No entres." }
      ],
      repeat: [
        { speaker: "COLMENA", voice: null, text: "La celda sigue esperando." },
        { speaker: "IMPRESIÓN", voice: null, text: "¿Quién la dejó vacía?" },
        { speaker: "ECO", voice: null, text: "Ahora no. Cruza." }
      ]
    },
    "boss:3": {
      id: "boss:3",
      kind: "boss",
      entity: "TALADRO",
      title: "La misma pared, otra vez.",
      first: [
        { speaker: "TALADRO", voice: null, text: "Ruta reconocida. Esta vez se sella completa." },
        { speaker: "IMPRESIÓN", voice: null, text: "¿Por aquí entré antes de no acordarme?" },
        { speaker: "ECO", voice: null, text: "Sí. Sal de la línea marcada." }
      ],
      repeat: [
        { speaker: "TALADRO", voice: null, text: "Sellado anterior insuficiente." },
        { speaker: "IMPRESIÓN", voice: null, text: "¿Estás enojado con la pared o conmigo?" },
        { speaker: "ECO", voice: null, text: "Con la ruta. Deja la ruta." }
      ]
    },
    "boss:4": {
      id: "boss:4",
      kind: "boss",
      entity: "ESPIRAL",
      title: "La vuelta se cerró.",
      first: [
        { speaker: "ESPIRAL", voice: null, text: "Primera vuelta recuperada. Esta es la continuación." },
        { speaker: "IMPRESIÓN", voice: null, text: "¿Dónde empezó? Tú sí lo sabes, ECO." },
        { speaker: "ECO", voice: null, text: "Lo sé. Si paro a contarlo, caes." }
      ],
      repeat: [
        { speaker: "ESPIRAL", voice: null, text: "El giro vuelve a su punto." },
        { speaker: "IMPRESIÓN", voice: null, text: "¿Y si su punto soy yo?" },
        { speaker: "ECO", voice: null, text: "Entonces muévete." }
      ]
    },
    "boss:5": {
      id: "boss:5",
      kind: "boss",
      entity: "CARROÑERO",
      title: "Ya sabe de quién son.",
      first: [
        { speaker: "CARROÑERO", voice: null, text: "Restos con dueña. Recuperación prioritaria." },
        { speaker: "IMPRESIÓN", voice: null, text: "El que guarda sobras ya no dice que caen. ¿Me quiere entera?" },
        { speaker: "ECO", voice: null, text: "Entera. En foco, puedes salir." }
      ],
      repeat: [
        { speaker: "CARROÑERO", voice: null, text: "Falta una pieza. La más reciente." },
        { speaker: "IMPRESIÓN", voice: null, text: "¿Soy yo la pieza?" },
        { speaker: "ECO", voice: null, text: "No si sigues volando." }
      ]
    },
    "boss:6": {
      id: "boss:6",
      kind: "boss",
      entity: "GÉMINIS",
      title: "Las dos recuerdan lo mismo.",
      first: [
        { speaker: "GÉMINIS", voice: null, text: "Antes y después coinciden. Eres la misma." },
        { speaker: "IMPRESIÓN", voice: null, text: "Nunca se ponían de acuerdo. ¿Por qué ahora sí?" },
        { speaker: "ECO", voice: null, text: "Te reconocieron. Vigila a las dos." }
      ],
      repeat: [
        { speaker: "GÉMINIS", voice: null, text: "Una apunta atrás. La otra, adelante." },
        { speaker: "IMPRESIÓN", voice: null, text: "¿Cuál de las dos me conoció primero?" },
        { speaker: "ECO", voice: null, text: "Ninguna importa ahora. Muévete." }
      ]
    },
    "boss:7": {
      id: "boss:7",
      kind: "boss",
      entity: "FORJA",
      title: "El molde era de alguien.",
      first: [
        { speaker: "FORJA", voice: null, text: "Molde identificado. Placas al límite." },
        { speaker: "IMPRESIÓN", voice: null, text: "¿La parte que me falta está aquí dentro?" },
        { speaker: "ECO", voice: null, text: "No entres a buscarla. Carril menta." }
      ],
      repeat: [
        { speaker: "FORJA", voice: null, text: "La forma sigue incompleta." },
        { speaker: "IMPRESIÓN", voice: null, text: "Antes te daba igual. ¿Ahora quieres terminarme?" },
        { speaker: "ECO", voice: null, text: "Quiere fundirte. Las líneas grises mienten." }
      ]
    },
    "boss:8": {
      id: "boss:8",
      kind: "boss",
      entity: "CANCERBERO",
      title: "La línea ya tiene nombre.",
      first: [
        { speaker: "CANCERBERO", voice: null, text: "Registro anterior localizado. Umbral cerrado." },
        { speaker: "IMPRESIÓN", voice: null, text: "Ya no anotas una línea vacía. ¿Qué escribiste?" },
        { speaker: "ECO", voice: null, text: "No lo escuches. Tres torretas." }
      ],
      repeat: [
        { speaker: "CANCERBERO", voice: null, text: "La cuenta vuelve a abrirse." },
        { speaker: "IMPRESIÓN", voice: null, text: "¿Ese nombre es mío, ECO?" },
        { speaker: "ECO", voice: null, text: "Lo fue. Sigue." }
      ]
    },
    "boss:9": {
      id: "boss:9",
      kind: "boss",
      entity: "ORÁCULO",
      title: "Apareció el primer renglón.",
      first: [
        { speaker: "ORÁCULO", voice: null, text: "Principio recuperado. Trayectoria completa." },
        { speaker: "IMPRESIÓN", voice: null, text: "Tú leías todo menos eso. ¿Cómo termino?" },
        { speaker: "ECO", voice: null, text: "Todavía no está escrito. Cambia de rumbo." }
      ],
      repeat: [
        { speaker: "ORÁCULO", voice: null, text: "El recorrido converge." },
        { speaker: "IMPRESIÓN", voice: null, text: "¿Estás seguro o quieres estarlo?" },
        { speaker: "ECO", voice: null, text: "Desmiéntelo. Ahora." }
      ]
    },
    "boss:10": {
      id: "boss:10",
      kind: "boss",
      entity: "LEVIATÁN",
      title: "Clasificación revisada.",
      first: [
        { speaker: "LEVIATÁN", voice: null, text: "Clasificación revisada: retorno. Respuesta máxima." },
        { speaker: "IMPRESIÓN", voice: null, text: "Si ya no soy una infección, ¿por qué sigues cerrando?" },
        { speaker: "ECO", voice: null, text: "Porque teme lo que traes. Sigue el carril marcado." }
      ],
      repeat: [
        { speaker: "LEVIATÁN", voice: null, text: "Retorno confirmado. Contención total." },
        { speaker: "IMPRESIÓN", voice: null, text: "¿Qué traía, ECO? Contéstame." },
        { speaker: "ECO", voice: null, text: "Traías… Después. Vive primero." }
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