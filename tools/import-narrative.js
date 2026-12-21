#!/usr/bin/env node
/* ============================================================
   import-narrative.js - convierte los Markdown narrativos aprobados
   en js/narrative-data.js sin reformatear el texto.

   Uso:
     node tools/import-narrative.js \
       <primeras-impresiones-51.md> \
       <primeras-impresiones-guardianes-v2.md> \
       <primeras-impresiones-naves.md> \
       <conversaciones-18.md> \
       <impresiones-piloto.md> \
       <texto-consolidado-por-nodo.md>

   No inventa entradas: solo mapea nombres conocidos a ids del juego.
   Si un nombre no esta en el mapa, lo informa y lo omite.
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const outPath = path.join(root, 'js', 'narrative-data.js');

const args = process.argv.slice(2);
if (args.length < 6) {
  console.error('Uso: node tools/import-narrative.js <impresiones51.md> <guardianes-v2.md> <naves.md> <conversaciones.md> <piloto.md> <consolidado.md>');
  process.exit(1);
}

const [impressionsFile, guardianImpressionsFile, shipImpressionsFile, conversationsFile, pilotFile, consolidatedFile] = args;

function read(file) {
  return fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
}

/* ---------- mapas de nombres visibles a ids del juego ---------- */
const IMPRESSION_IDS = {
  // enemigos
  'ZÁNGANO': 'enemy:grunt',
  'PÓLIPO': 'enemy:shooter',
  'TEJEDOR': 'enemy:weaver',
  'LINFOCITO': 'enemy:kamikaze',
  'BLINDADO': 'enemy:tank',
  'AGUIJÓN': { id: 'enemy:needle', title: 'AGUJA' },
  'MANTO NACARADO': 'enemy:mantle',
  'MÍMICA': 'enemy:mimic',
  'VÁLVULA BRANQUIAL': 'enemy:valve',
  'LENTE VIGÍA': 'enemy:lens',
  'OOTECA': 'enemy:ootheca',
  'RECICLADOR': 'enemy:recycler',
  'PARÁSITO DE ECO': 'enemy:parasite',
  'QUISTE': 'enemy:cyst',
  // jefes
  'VIGÍA': 'boss:1',
  'COLMENA': 'boss:2',
  'TALADRO': 'boss:3',
  'ESPIRAL': 'boss:4',
  'CARROÑERO': 'boss:5',
  'GÉMINIS': 'boss:6',
  'FORJA': 'boss:7',
  'CANCERBERO': 'boss:8',
  'ORÁCULO': 'boss:9',
  'KRAKEN · LEVIATÁN': 'boss:10',
  // guardianes
  'ALVÉOLO': 'guardian:alveolo',
  'REVERSO': 'guardian:reverso',
  'CÁMARA VESTIGIAL': 'guardian:vestigial',
  'SINCRO': 'guardian:sincro',
  'CRISOL': 'guardian:crisol',
  'BASTIÓN': 'guardian:bastion',
  'ANTÍFONA': 'guardian:antifona',
  'PRESAGIO': 'guardian:presagio',
  // tienda
  'PLANO DE PUNTERÍA': 'shop:blueprint:aim',
  'PLANO DE DRON': 'shop:blueprint:drone',
  'PLANO DE LÁSER ORBITAL': 'shop:blueprint:laser',
  'PLANO DE CADENA VOLTAICA': 'shop:blueprint:chain',
  'PLANO DE IMÁN': 'shop:blueprint:magnet',
  'PLANO DE ESPEJO': 'shop:blueprint:mirror',
  'PLANO DE SOBRECARGA': 'shop:blueprint:overdrive',
  'PLANO DE MISILES': 'shop:blueprint:homing',
  'PLANO DE CÁMARA LENTA': 'shop:blueprint:slow',
  'PLANO DE SINGULARIDAD': 'shop:blueprint:singularity',
  'SINCRONÍA DE DISPARO': 'shop:upgrade:cadence',
  'TIMÓN DE INERCIA': 'shop:upgrade:navigation',
  'RECUPERADOR DE ALEACIÓN': 'shop:upgrade:salvage',
  'BOBINA DE SALIDA': 'shop:kit:volley',
  'PRISMA PREIMPRESO': 'shop:kit:prism',
  'PURGA DE MUESTRA · I': 'shop:counter:purge',
  'PURGA DE MUESTRA': 'shop:counter:purge',
  'PURGA DE MUESTRA · II': 'shop:counter:purge:2',
  'PURGA DE MUESTRA · III': 'shop:counter:purge:3',
  'PURGA DE MUESTRA · IV': 'shop:counter:purge:4',
  'SEÑUELO DE LECTURA': 'shop:counter:bait',
  'RUIDO DE ECO': 'shop:counter:blind',
  'CASCO DE SERVICIO': 'shop:paint:standard',
  'COBRE DE SALVAMENTO': 'shop:paint:copper',
  'ESPORA DE ECO': 'shop:paint:spore',
  'MARFIL DE OOTECA': 'shop:paint:bone',
  'TRAZA DE ECO': 'shop:paint:echoTrace',
  'MANTO TERMINAL': 'shop:paint:leviathan',
  // naves
  'BRÚJULA': 'ship:vega',
  'ROMPEOLAS': 'ship:titan',
  'AGUJA': { id: 'ship:specter', title: 'ESTILETE', todo: 'El texto pregunta por "casi el mismo nombre que esas cosas que atacan"; solo tiene sentido con AGUJA.' },
  'FARO': 'ship:aurora',
  'ARIETE': 'ship:quasar',
  'YESCA': 'ship:nova',
};

const BOSS_IDS = {
  'VIGÍA': 'boss:1', 'COLMENA': 'boss:2', 'TALADRO': 'boss:3', 'ESPIRAL': 'boss:4',
  'CARROÑERO': 'boss:5', 'GÉMINIS': 'boss:6', 'FORJA': 'boss:7', 'CANCERBERO': 'boss:8',
  'ORÁCULO': 'boss:9', 'KRAKEN · LEVIATÁN': 'boss:10',
};
const GUARDIAN_IDS = {
  'ALVÉOLO': 'guardian:alveolo', 'REVERSO': 'guardian:reverso', 'CÁMARA VESTIGIAL': 'guardian:vestigial',
  'SINCRO': 'guardian:sincro', 'CRISOL': 'guardian:crisol', 'BASTIÓN': 'guardian:bastion',
  'ANTÍFONA': 'guardian:antifona', 'PRESAGIO': 'guardian:presagio',
};

const unknown = [];

function speakerLine(line) {
  const match = line.match(/^>\s*\*\*(.+?):\*\*\s*(.*)$/);
  if (!match) return null;
  let speaker = match[1].trim();
  let voice = null;
  const voiceMatch = speaker.match(/^(.+?)\s*\((.+)\)$/);
  if (voiceMatch) { speaker = voiceMatch[1].trim(); voice = voiceMatch[2].trim(); }
  return { speaker, voice, text: match[2].trim() };
}

function mappedImpression(rawHeading) {
  const raw = String(rawHeading || '');
  const clean = raw.replace(/[\(\[][^)\]]*[\)\]]/g, '').trim();
  // AGUJA es enemigo y tambien nombre propuesto de nave: el encabezado manda.
  if (/^AGUJA\b/i.test(clean) && /enemigo/i.test(raw)) return 'enemy:needle';
  const direct = IMPRESSION_IDS[clean];
  if (direct) return direct;
  const base = clean.split('·')[0].trim();
  return IMPRESSION_IDS[base] || null;
}

function normalizeMapped(mapped) {
  if (typeof mapped === 'string') return { id: mapped, title: null, todo: null };
  return { id: mapped.id, title: mapped.title || null, todo: mapped.todo || null };
}

/* ---------- 1. primeras impresiones ---------- */
function parseImpressions(file, result, allowedPrefix) {
  let current = null;
  for (const line of read(file).split('\n')) {
    const heading = line.match(/^#{2,3}\s+(.+)$/);
    if (heading) {
      const raw = heading[1].trim();
      if (/^\d+\.\d+/.test(raw) || /^PARTE\b/.test(raw)) { current = null; continue; }
      const mapped = mappedImpression(raw);
      if (!mapped) { current = null; continue; }
      const norm = normalizeMapped(mapped);
      if (allowedPrefix && !norm.id.startsWith(allowedPrefix)) { current = null; continue; }
      current = norm.id;
      if (!result[current]) result[current] = { id: current, kind: current.split(':')[0], title: norm.title || raw.replace(/[\(\[][^)\]]*[\)\]]/g, '').split('·')[0].trim(), todo: norm.todo, lines: [] };
      continue;
    }
    if (!current) continue;
    const parsed = speakerLine(line);
    if (parsed) result[current].lines.push(parsed);
  }
}

/* ---------- 2. conversaciones largas ---------- */
function parseConversations(file) {
  const result = {};
  let current = null;
  let variant = null;
  for (const line of read(file).split('\n')) {
    const heading = line.match(/^##\s+\[ORDEN\s+\d+\]\s+(.+)$/);
    if (heading) {
      const raw = heading[1].trim();
      const name = raw.replace(/\s*·\s*(Nodo\s+\d+|guardi[^·]*).*$/i, '').trim();
      const guardian = /guardi/i.test(raw);
      const id = guardian ? GUARDIAN_IDS[name] : BOSS_IDS[name];
      if (!id) { unknown.push(raw); current = null; continue; }
      current = result[id] = {
        id,
        kind: guardian ? 'guardian' : 'boss',
        entity: name,
        title: '',
        first: [],
        repeat: [],
      };
      variant = null;
      continue;
    }
    if (!current) continue;
    const sub = line.match(/^###\s+(.+)$/);
    if (sub) {
      const raw = sub[1].trim().toLowerCase();
      if (raw.includes('primera')) variant = 'first';
      else if (raw.includes('caídas')) variant = 'repeat';
      else variant = null;
      continue;
    }
    const entry = line.match(/^\*\*Entrada:\*\*\s*"(.*)"\s*$/);
    if (entry) { current.title = entry[1]; continue; }
    if (!variant) continue;
    const parsed = speakerLine(line);
    if (parsed) current[variant].push(parsed);
  }
  return result;
}

/* ---------- 3. textos de ECO para las impresiones de piloto ---------- */
function parsePilot(file) {
  const result = {};
  let key = null;
  let inEco = false;
  for (const line of read(file).split('\n')) {
    const heading = line.match(/^##\s+IMPRESIÓN\s+.+?\(`([^`]+)`\)\s*$/);
    if (heading) { key = heading[1]; result[key] = []; inEco = false; continue; }
    if (!key) continue;
    if (/^\*\*Texto de ECO:\*\*/.test(line)) { inEco = true; continue; }
    if (/^\*\*Efecto/.test(line)) { inEco = false; continue; }
    if (inEco) {
      const quote = line.match(/^>\s*(.*)$/);
      if (quote) result[key].push(quote[1].trim());
    }
  }
  return result;
}

/* ---------- 4. llegadas, guardianes y finales del consolidado ---------- */
function stripDesignNotes(text) {
  // Quita las notas de diseño al final: *(comparación: ...)*, *(cuerpo...)*, etc.
  let out = String(text || '');
  const notes = [];
  out = out.replace(/\s*\*\(([^)]*)\)\*/g, (all, note) => { notes.push(note.trim()); return ''; });
  return { text: out.trim(), notes };
}

function parseTableRow(line) {
  if (!/^\|/.test(line)) return null;
  const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
  if (cells.length < 2) return null;
  if (/^-+$/.test(cells[0].replace(/\s/g, ''))) return null;
  if (/^Hablante$/i.test(cells[0]) || /^Momento$/i.test(cells[0])) return null;
  return cells;
}

function impressionLine(cells) {
  const speaker = cells[0].toUpperCase();
  const cleaned = stripDesignNotes(cells[1]);
  if (speaker !== 'IMPRESIÓN') return [{ speaker, text: cleaned.text }];
  if (cleaned.text) return [{ speaker: 'IMPRESIÓN', text: cleaned.text }];
  // Linea enteramente parentetica: es una descripcion del cuerpo hecha por ECO.
  // Las notas meta ("cuerpo descrito por ECO") no son texto de juego.
  const note = cleaned.notes
    .filter((entry) => !/cuerpo descrito|no por ella|regla de|nota de dise/i.test(entry))
    .join(' ');
  return note ? [{ speaker: 'ECO', text: note, italic: true }] : [];
}

function parseConsolidated(file) {
  const arrivals = { boss: {}, guardian: {} };
  const endings = {};
  const closes = {};
  let seal = '';
  let boss = null;
  let guardian = null;
  let block = null;
  let ending = null;
  let panel = null;

  for (const line of read(file).split('\n')) {
    const bossHeading = line.match(/^##\s+Jefe:\s+(.+)$/);
    if (bossHeading) {
      const name = bossHeading[1].trim();
      const id = BOSS_IDS[name];
      boss = id ? Number(id.split(':')[1]) : null;
      guardian = null; block = null; ending = null; panel = null;
      if (boss) arrivals.boss[boss] = { id: boss, name, arrival: [], appear: '', defeat: [] };
      continue;
    }
    const guardianHeading = line.match(/^##\s+Guardián previo:\s+(.+?)\s*·/);
    if (guardianHeading) {
      const name = guardianHeading[1].trim();
      const id = GUARDIAN_IDS[name];
      guardian = id ? id.split(':')[1] : null;
      boss = null; block = null; ending = null; panel = null;
      if (guardian) arrivals.guardian[guardian] = { id: guardian, name, challenge: '', victory: '', retreat: '', impression: '' };
      continue;
    }
    const endingHeading = line.match(/^##\s+(REPAIR|BREACH|ECHO|DISCHARGE)\s+·\s+"(.+?)"\s+\(hablante:\s*(.+?)\)/);
    if (endingHeading) {
      const key = endingHeading[1].toLowerCase();
      ending = endings[key] = { key, title: endingHeading[2], speaker: endingHeading[3], panels: [] };
      boss = null; guardian = null; block = null; panel = null;
      continue;
    }
    const sub = line.match(/^###\s+(.+)$/);
    if (sub) {
      const raw = sub[1].trim().toLowerCase();
      block = raw.includes('llegada') ? 'arrival' : raw.includes('intro') ? 'intro' : null;
      continue;
    }
    const panelHeading = line.match(/^\*\*Panel\s+(\d+)\*\*/);
    if (panelHeading && ending) {
      panel = { label: 'Panel ' + panelHeading[1], caption: '', dialogue: '' };
      ending.panels.push(panel);
      continue;
    }
    if (ending && panel) {
      const caption = line.match(/^-\s+\*\*Rótulo:\*\*\s*(.*)$/);
      if (caption) { panel.caption = caption[1].replace(/^"(.*)"$/, '$1').trim(); continue; }
      const dialogue = line.match(/^-\s+\*\*Diálogo:\*\*\s*(.*)$/);
      if (dialogue) { panel.dialogue = dialogue[1].trim(); continue; }
    }
    if (!boss && !guardian) continue;
    const cells = parseTableRow(line);
    if (!cells) continue;
    if (boss && arrivals.boss[boss]) {
      if (block === 'arrival') {
        arrivals.boss[boss].arrival.push(...impressionLine(cells));
      } else if (block === 'intro') {
        const moment = cells[0];
        const cleaned = stripDesignNotes(cells[1]);
        if (/^Al aparecer/i.test(moment)) arrivals.boss[boss].appear = cleaned.text;
        else if (/^Al caer/i.test(moment)) arrivals.boss[boss].defeat.push({ speaker: NK_BOSS_NAME(boss), text: cleaned.text });
        else if (/^Impresión/i.test(moment)) {
          if (cleaned.text) arrivals.boss[boss].defeat.push({ speaker: 'IMPRESIÓN', text: cleaned.text });
          else if (cleaned.notes.length) arrivals.boss[boss].defeat.push({ speaker: 'ECO', text: cleaned.notes.join(' '), italic: true });
        }
      }
    } else if (guardian && arrivals.guardian[guardian]) {
      const moment = cells[0].toLowerCase();
      const text = cells[1].trim();
      if (moment.startsWith('reto')) arrivals.guardian[guardian].challenge = text;
      else if (moment.startsWith('victoria')) arrivals.guardian[guardian].victory = text;
      else if (moment.startsWith('retirada')) arrivals.guardian[guardian].retreat = text;
      else if (moment.startsWith('impresión')) arrivals.guardian[guardian].impression = text;
    }
  }

  // Cierres y Sello de Cero.
  const text = read(file);
  const closeRe = /-\s+(repair|breach|echo|discharge)\s*\/\s*([^(\n]+?)\s*\((?:KRAKEN|ECO)\)/gi;
  let match;
  while ((match = closeRe.exec(text))) closes[match[1].toLowerCase()] = match[2].trim();
  const sealMatch = text.match(/Sello de Cero \(ECO\):\s*"([^"]+)"/);
  if (sealMatch) seal = sealMatch[1];

  return { arrivals, endings, closes, seal };
}

let bossNames = {};
function setBossNames(list) { bossNames = list; }
function NK_BOSS_NAME(id) { return bossNames[id] || ('NODO ' + id); }

/* ---------- ejecutar ---------- */
const impressions = {};
parseImpressions(impressionsFile, impressions);
parseImpressions(guardianImpressionsFile, impressions, 'guardian:');
parseImpressions(shipImpressionsFile, impressions, 'ship:');

/* CORRECCIONES_AGENTE_ESTILETE_Y_DOCTRINAS.md: reemplazo aprobado de la
   entrada de la nave `specter`. Las lineas 4 y 6 se ajustan a hechos del
   codigo: velocidad y cadencia extremas, foco certero y lifeMod -1. */
const SHIP_IMPRESSION_OVERRIDES = {
  'ship:specter': {
    title: 'ESTILETE',
    lines: [
      { speaker: 'IMPRESIÓN', voice: null, text: 'Esta se ve más liviana que las otras. ¿Cómo se llama?' },
      { speaker: 'ECO', voice: null, text: 'Estilete. Dato… no ampliable.' },
      { speaker: 'IMPRESIÓN', voice: null, text: 'Suena a algo pequeño que entra por donde otros no caben. ¿Es eso?' },
      { speaker: 'ECO', voice: null, text: '…Hoja corta. Rápida. En foco, certera.' },
      { speaker: 'IMPRESIÓN', voice: null, text: '¿Y se rompe fácil?' },
      { speaker: 'ECO', voice: null, text: 'Registro… incompleto. Un casco menos. No lo olvides.' },
    ],
  },
};
for (const [id, override] of Object.entries(SHIP_IMPRESSION_OVERRIDES)) {
  if (!impressions[id]) continue;
  impressions[id].title = override.title;
  impressions[id].lines = override.lines;
  impressions[id].todo = null;
}

const conversations = parseConversations(conversationsFile);
const pilot = parsePilot(pilotFile);

// Las cuatro Purga de Muestra comparten una sola funcion en el codigo y no
// tienen Nodo fijo asignado. Solo la primera se integra; II-IV se descartan.
for (const id of Object.keys(impressions)) {
  if (/^shop:counter:purge:\d+$/.test(id)) delete impressions[id];
}

// Nombres de jefe para las lineas de derrota ("Al caer").
const bossNameMap = {};
for (const [name, id] of Object.entries(BOSS_IDS)) bossNameMap[Number(id.split(':')[1])] = name;
setBossNames(bossNameMap);
const consolidated = parseConsolidated(consolidatedFile);

const header = `/* ============================================================
   narrative-data.js - Textos narrativos cerrados (GENERADO)
   Generado por tools/import-narrative.js a partir de los Markdown
   aprobados. No editar a mano: vuelve a ejecutar el importador.
   Conserva tildes, guiones y puntos suspensivos exactos.
   ============================================================ */
(function (NK) {
  'use strict';
`;

const body = [
  '  NK.FIRST_IMPRESSIONS = ' + JSON.stringify(impressions, null, 2) + ';',
  '  NK.CONVERSATIONS = ' + JSON.stringify(conversations, null, 2) + ';',
  '  NK.PILOT_IMPRINT_TEXTS = ' + JSON.stringify(pilot, null, 2) + ';',
  '  NK.ARRIVALS = ' + JSON.stringify(consolidated.arrivals, null, 2) + ';',
  '  NK.ENDING_COMICS = ' + JSON.stringify(consolidated.endings, null, 2) + ';',
  '  NK.NARRATIVE_CLOSES = ' + JSON.stringify(consolidated.closes, null, 2) + ';',
  '  NK.SEAL_CERO_TEXT = ' + JSON.stringify(consolidated.seal) + ';',
].join('\n\n');

const footer = `
})((function () { return this.NK || (this.NK = {}); })());
`;

fs.writeFileSync(outPath, header + body + footer, 'utf8');

console.log('Escrito ' + path.relative(root, outPath));
console.log('Primeras impresiones: ' + Object.keys(impressions).length);
console.log('Conversaciones: ' + Object.keys(conversations).length);
console.log('Impresiones de piloto: ' + Object.keys(pilot).length);
console.log('Llegadas de jefe: ' + Object.keys(consolidated.arrivals.boss).length);
console.log('Guardianes: ' + Object.keys(consolidated.arrivals.guardian).length);
console.log('Comics de final: ' + Object.keys(consolidated.endings).length);
console.log('Cierres: ' + Object.keys(consolidated.closes).length);
if (unknown.length) console.log('Sin mapear: ' + unknown.join(' | '));
