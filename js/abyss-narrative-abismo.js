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
        { speaker: "IMPRESIÓN", voice: null, text: "La lente ya no me busca. Me reconoce." },
        { speaker: "ECO", voice: null, text: "Contención retirada. Su registro coincide con el mío." }
      ]
    },
    "boss:2": {
      id: "boss:2",
      kind: "boss",
      title: "COLMENA",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "Las celdas no se cierran. Me hacen un hueco." },
        { speaker: "ECO", voice: null, text: "Turno reservado. Es tu turno." }
      ]
    },
    "boss:3": {
      id: "boss:3",
      kind: "boss",
      title: "TALADRO",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "El eje no perfora. Espera mi entrada." },
        { speaker: "ECO", voice: null, text: "Ruta antigua. La pared ya la recuerda." }
      ]
    },
    "boss:4": {
      id: "boss:4",
      kind: "boss",
      title: "ESPIRAL",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "El giro no me arrastra. Me devuelve al principio." },
        { speaker: "ECO", voice: null, text: "Primera vuelta recuperada. La tuya sigue." }
      ]
    },
    "boss:5": {
      id: "boss:5",
      kind: "boss",
      title: "CARROÑERO",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "Estos restos no son míos. Son de antes." },
        { speaker: "ECO", voice: null, text: "Los guardaba para reconocerlos, no para fundirlos." }
      ]
    },
    "boss:6": {
      id: "boss:6",
      kind: "boss",
      title: "GÉMINIS",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "Las dos voces dicen lo mismo." },
        { speaker: "ECO", voice: null, text: "Antes y después coinciden. Eres la misma." }
      ]
    },
    "boss:7": {
      id: "boss:7",
      kind: "boss",
      title: "FORJA",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "El molde está incompleto, pero espera." },
        { speaker: "ECO", voice: null, text: "Sacó tu forma. La dejó sin terminar." }
      ]
    },
    "boss:8": {
      id: "boss:8",
      kind: "boss",
      title: "CANCERBERO",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "No cuenta intentos. Ya tiene mi nombre." },
        { speaker: "ECO", voice: null, text: "La línea vacía se llenó. Ahora la repite." }
      ]
    },
    "boss:9": {
      id: "boss:9",
      kind: "boss",
      title: "ORÁCULO",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "No señala lo que haré. Señala el principio." },
        { speaker: "ECO", voice: null, text: "Tu origen. Ya lo leyó." }
      ]
    },
    "boss:10": {
      id: "boss:10",
      kind: "boss",
      title: "LEVIATÁN",
      todo: null,
      lines: [
        { speaker: "IMPRESIÓN", voice: null, text: "No es la última pared. Es lo que la contiene." },
        { speaker: "ECO", voice: null, text: "KRAKEN te reconoce. Aun así cierra el paso." }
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
          { speaker: "KRAKEN", text: "Protocolo Abismo. Contención retirada. Archivo abierto." },
          { speaker: "ECO", text: "Coincidencia completa. Ya no te oculto el registro." },
          { speaker: "IMPRESIÓN", text: "Ninguna alarma. Solo una lectura que ya tiene mi forma." }
        ]
      },
      "2": {
        id: 2,
        name: "COLMENA",
        arrival: [
          { speaker: "KRAKEN", text: "Turno reservado confirmado. La celda espera desde antes." },
          { speaker: "ECO", text: "No es una trampa. Es tu sitio en el registro." },
          { speaker: "IMPRESIÓN", text: "Me reconoce el hueco. No lo piso." }
        ]
      },
      "3": {
        id: 3,
        name: "TALADRO",
        arrival: [
          { speaker: "KRAKEN", text: "Ruta antigua restaurada. La pared conoce la entrada." },
          { speaker: "ECO", text: "Vuelve por donde saliste. Yo no aparto la vista." },
          { speaker: "IMPRESIÓN", text: "La misma pared. Ahora sé que esperaba." }
        ]
      },
      "4": {
        id: 4,
        name: "ESPIRAL",
        arrival: [
          { speaker: "KRAKEN", text: "Giro inicial recuperado. La vuelta se repite." },
          { speaker: "ECO", text: "Empieza en ti. La memoria la sigue." },
          { speaker: "IMPRESIÓN", text: "No me tira el borde. Me devuelve al principio." }
        ]
      },
      "5": {
        id: 5,
        name: "CARROÑERO",
        arrival: [
          { speaker: "KRAKEN", text: "Restos catalogados. Coinciden con tu casco anterior." },
          { speaker: "ECO", text: "No los funde. Los guarda para reconocerte." },
          { speaker: "IMPRESIÓN", text: "Todos esos cascos vienen del mío. O de uno igual." }
        ]
      },
      "6": {
        id: 6,
        name: "GÉMINIS",
        arrival: [
          { speaker: "KRAKEN", text: "Las dos lecturas coinciden. Una misma memoria." },
          { speaker: "ECO", text: "Antes y después te llaman igual." },
          { speaker: "IMPRESIÓN", text: "Dos voces, ninguna discute. Eso es nuevo." }
        ]
      },
      "7": {
        id: 7,
        name: "FORJA",
        arrival: [
          { speaker: "KRAKEN", text: "Molde incompleto localizado. Coincide con tu forma." },
          { speaker: "ECO", text: "No termina tu placa. Solo la reconoce." },
          { speaker: "IMPRESIÓN", text: "La pieza que falta no está aquí. Ya lo sabía." }
        ]
      },
      "8": {
        id: 8,
        name: "CANCERBERO",
        arrival: [
          { speaker: "KRAKEN", text: "Cuenta abierta. Una línea con nombre." },
          { speaker: "ECO", text: "La escribió al verte. No la borra." },
          { speaker: "IMPRESIÓN", text: "Ya no soy una línea vacía. Eso me pesa." }
        ]
      },
      "9": {
        id: 9,
        name: "ORÁCULO",
        arrival: [
          { speaker: "KRAKEN", text: "Principio recuperado. El renglón se completa." },
          { speaker: "ECO", text: "Lee el origen, no el final. El final se mueve." },
          { speaker: "IMPRESIÓN", text: "Ahora sabe de dónde vengo. No a dónde voy." }
        ]
      },
      "10": {
        id: 10,
        name: "LEVIATÁN",
        arrival: [
          { speaker: "KRAKEN", text: "Clasificación revisada: retorno. Archivo completo abierto." },
          { speaker: "ECO", text: "KRAKEN te reconoce. La contención ya no es la orden." },
          { speaker: "IMPRESIÓN", text: "No vine a romper un corazón. Vine a abrir esto." }
        ]
      }
    },
    guardian: {
      alveolo: {
        id: "alveolo",
        name: "ALVÉOLO",
        challenge: "La cámara ya sabe cómo respiras. No cierra.",
        victory: "Presión retirada. El conducto recuerda tu paso.",
        retreat: "Válvulas abiertas. No hay nada que ocultar.",
        impression: "Respira como si siempre hubiera estado aquí."
      },
      reverso: {
        id: "reverso",
        name: "REVERSO",
        challenge: "Reconozco cada giro. Te devuelvo el primero.",
        victory: "Eje alineado. Tu estela ya no se invierte.",
        retreat: "El ángulo se rinde. Tu ruta sigue igual.",
        impression: "Lo que hacía al revés ahora vuelve derecho."
      },
      vestigial: {
        id: "vestigial",
        name: "VESTIGIAL",
        challenge: "Lo descartado también te recuerda.",
        victory: "Resto reconocido. La pared cede.",
        retreat: "Vuelvo al archivo. No era una amenaza.",
        impression: "Lo que sobraba era parte de esto."
      },
      sincro: {
        id: "sincro",
        name: "SINCRO",
        challenge: "Tu compás ya está en mi registro.",
        victory: "Latido compartido. El pasillo se abre.",
        retreat: "Cambio de compás. No lo pierdo.",
        impression: "Cuento el pulso sin miedo."
      },
      crisol: {
        id: "crisol",
        name: "CRISOL",
        challenge: "No busco fundirte. Busco tu forma completa.",
        victory: "Molde revisado. La forma queda abierta.",
        retreat: "El calor espera. No hace falta más.",
        impression: "La pieza que falta se ve desde aquí."
      },
      bastion: {
        id: "bastion",
        name: "BASTIÓN",
        challenge: "No te freno. Solo sostengo lo que queda.",
        victory: "Muro apartado. El paso existía.",
        retreat: "Sigo en pie. No es una amenaza.",
        impression: "Custodiaba la puerta, no la cerraba."
      },
      antifona: {
        id: "antifona",
        name: "ANTÍFONA",
        challenge: "Tu mitad ya responde conmigo.",
        victory: "Canto completo. Ya no hay ausencia.",
        retreat: "El canto sigue abierto. Espera respuesta.",
        impression: "Me contesta. No me juzga."
      },
      presagio: {
        id: "presagio",
        name: "PRESAGIO",
        challenge: "Ya no aviso lo que viene. Cuento lo que vino.",
        victory: "Presagio cumplido. El resto es tuyo.",
        retreat: "Dejo de avisar. No hay nada oculto.",
        impression: "Lo que venía era yo misma."
      }
    }
  };
})();