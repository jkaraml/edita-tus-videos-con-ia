// Escribe storyboard.json del ejemplo sin cámara. Edita este archivo, no el JSON: `node projects/faceless-ai-voice/build-storyboard.mjs`
// (después de copiar el ejemplo: cp -R examples/faceless-ai-voice projects/faceless-ai-voice).
// Guion en script.md. Estilo minimal (modos charcoal y claude) más el kit de la app (library/ui/claude) para la terminal,
// el prompt y la bitácora. Voz local gratis en español (Kokoro em_alex): npm run voice faceless-ai-voice.
// Cada golpe cae en una palabra dicha: w(escena, palabra) lee voice/voice.json (segundos desde el inicio de la escena).
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const voiceFile = join(dir, 'voice/voice.json');
const voice = existsSync(voiceFile) ? JSON.parse(readFileSync(voiceFile, 'utf8')) : null;
const LEAD = 0;      // storyboard "lead": 0, the cut lands on the first word (pipeline/timeline.js)
const bare = s => s.replace(/[^\p{L}\p{N}'+-]/gu, '').toLowerCase();
const lines = {};
function w(shot, word, {nth = 1, dt = 0} = {}) {
  const spoken = voice?.shots?.[shot];
  const tokens = spoken && spoken.text === lines[shot] ? spoken.words : null;
  const list = tokens ?? lines[shot].split(/\s+/).map((text, i) => ({text, start: i * .3}));
  let seen = 0;
  for (const tok of list) if (bare(tok.text) === bare(word) && ++seen === nth) return +(LEAD + tok.start + dt).toFixed(3);
  throw Error(`${shot}: no word "${word}" (#${nth}) in "${lines[shot]}"`);
}

const hold = {cta: 1.2};
const shots = [];
const KICK = {3: .9, 2: .55, 1: .3}, HIT = {3: ['thump', -15], 2: ['pop_hi', -20]};
const sfx = (name, at, gain = -16) => ({name, at: +at.toFixed(3), gain});
function thin(list, gap) { const out = []; for (const x of list) if (!out.some(y => Math.abs(y.at - x.at) < gap)) out.push(x); return out.sort((a, b) => a.at - b.at); }

const DARK = 'charcoal', LIGHT = 'claude';
/** A minimal-theme scene in `mode`. */
const S = (piece, props = {}, mode = DARK) => ({background: {piece: `scenes/${piece}`, props: {...props, mode}}});
/** A Claude app piece (library/ui/claude) on the shot's field. */
const UI = (piece, props = {}) => ({background: {piece: `overlays/${piece}`, theme: 'ui/claude', props}});
const T = (name, seconds = .25) => ({name, seconds});
const SHOT = 'projects/faceless-ai-voice/assets/storyboard-page.png', SHOT_ASPECT = 1400 / 900;     // captura real del plan por escenas en español
const SPARK = ['#ff9a3d', '#f05a14'], SPARK_GLOW = 'rgba(255,122,26,.75)';

function shot(id, narration, {emphasis = {}, transition, tone, fx = () => []}, make) {
  lines[id] = narration;
  const candidates = make().map((c, i) => ({...c, status: i === 0 ? 'usable' : 'rejected'}));
  // the take has almost no pause between sentences, so a clip can end on its last word: the shot holds until that word
  // has ended (its audio starts LEAD in), so the caption never moves on while the word is still being said
  const spoken = voice?.shots?.[id], lastEnd = spoken?.words?.at(-1)?.end ?? 0;
  const duration = spoken?.text === narration ? +(Math.max(spoken.duration, lastEnd + LEAD + .04) + (hold[id] ?? 0)).toFixed(3) : undefined;
  const stressed = Object.entries(emphasis).flatMap(([word, level]) => { try { return [{at: w(id, word), level}]; } catch { return []; } });
  const kicks = thin(stressed.sort((a, b) => b.level - a.level).map(x => ({at: x.at, amp: KICK[x.level]})), .35);
  const sounds = thin([...fx(), ...stressed.filter(x => HIT[x.level]).map(x => sfx(HIT[x.level][0], x.at, HIT[x.level][1])),
    ...(shots.length ? [sfx('whoosh_fast', -.12, -16)] : [])], .25);
  shots.push({id, narration, ...(duration ? {duration} : {}), emphasis, tone: tone ?? DARK, ...(shots.length && transition ? {transition} : {}),
    camera: {push: .05, kicks}, sounds, candidates});
}
// Ritmo: una imagen nueva cada 1.1 s aprox., a media frase, en la palabra clave
// word; something always moving; voice from frame 0): one scene per phrase, hard cuts inside a sentence (no
// transition), a short punch between sentences, and timed beats inside every scene (stamps, strikes, chips, ticks).
const CUT = undefined, PUNCH = T('punch_zoom', .2);

// ---- apertura oscura (fondo oscuro, ícono que brilla)
shot('hook', 'Tu IA ya puede editar todos tus videos gratis.', {emphasis: {ia: 1, editar: 2, gratis: 3},
  fx: () => [sfx('whoosh_fast', 0, -14), sfx('impact', w('hook', 'editar'), -15), sfx('sparkle', w('hook', 'videos'), -18), sfx('stamp', w('hook', 'gratis'), -13), sfx('coin', w('hook', 'gratis', {dt: .25}), -16)]}, () => [
  S('real-wall', {clips: [0, 1, 2, 3, 4, 5].map(k => ({raw: `projects/faceless-ai-voice/assets/clips/${k}-raw.jpg`, edited: `projects/faceless-ai-voice/assets/clips/${k}-edited.jpg`})),
    clipW: 260, y: 100, editAt: .1, editDone: w('hook', 'videos', {dt: .3}), stamp: 'GRATIS', stampAt: w('hook', 'gratis'), popAt: 0}),
]);
shot('how', 'Así es como lo uso.', {emphasis: {así: 2, uso: 3}, transition: PUNCH,
  fx: () => [sfx('swish', w('how', 'Así'), -16), sfx('sparkle', w('how', 'uso'), -18)]}, () => [
  S('before-after', {before: 'Antes', after: 'Después', caption: 'MI MEJOR TRUCO', raw: 'projects/faceless-ai-voice/assets/clips/big-raw.jpg', edited: 'projects/faceless-ai-voice/assets/clips/big-edited.jpg', splitAt: w('how', 'Así'), popAt: 0}),
]);
shot('skip', 'Y el paso que hace que tus videos se vean bien', {emphasis: {paso: 1, bien: 3}, transition: PUNCH,
  fx: () => [0, 1, 2, 3, 4].map(k => sfx('pop', [.05, .3, .55, .8, 1.05][k], -18))}, () => [
  S('step-rail', {title: '5 pasos', steps: [{label: 'Instálalo', at: .05}, {label: 'Pídelo', at: .3}, {label: 'Lo planea', at: .55}, {label: 'Míralo', at: .8}, {label: 'Hazlo', at: 1.05}], popAt: 0}),
]);
shot('skipped', 'es el que casi todos se saltan.', {emphasis: {todos: 1, saltan: 3}, transition: CUT,
  fx: () => [sfx('stamp', w('skipped', 'saltan'), -14)]}, () => [
  S('step-rail', {title: '5 pasos', steps: [{label: 'Instálalo', at: 0}, {label: 'Pídelo', at: 0}, {label: 'Lo planea', at: 0}, {label: 'Míralo', at: 0}, {label: 'Hazlo', at: 0}], tagIndex: 3, tag: 'SE LO SALTAN', tagAt: w('skipped', 'saltan'), popAt: 0}),
]);
shot('one', 'Paso uno. Abre Claude Code,', {emphasis: {uno: 1, claude: 3}, transition: PUNCH,
  fx: () => [sfx('click', w('one', 'Abre'), -15), sfx('pop_hi', w('one', 'Claude'), -18)]}, () => [
  S('glow-icon', {icon: '✳', tile: SPARK, glow: SPARK_GLOW, label: 'Claude Code', sub: 'paso uno', popAt: 0}),
]);
shot('chatgpt', 'o Codex,', {emphasis: {codex: 3}, transition: CUT,
  fx: () => [sfx('swish', w('chatgpt', 'Codex', {dt: -.1}), -16), sfx('pop_hi', w('chatgpt', 'Codex'), -17)]}, () => [
  S('app-pair', {a: {icon: '✳', tile: SPARK, label: 'Claude Code'}, b: {icon: 'icon:bolt', tile: ['#34d399', '#10a37f'], label: 'Codex'}, word: 'o', inAt: w('chatgpt', 'Codex', {dt: -.1})}),
]);
shot('type', 'y escribe: instala este editor de video.', {emphasis: {escribe: 1, instala: 3}, transition: CUT,
  fx: () => [sfx('key_run', w('type', 'instala', {dt: -.1}), -16), sfx('click', w('type', 'video', {dt: .3}), -15)]}, () => [
  UI('terminal', {command: 'Instala este editor de video: https://github.com/jkaraml/edita-tus-videos-con-ia', reply: 'Instalando el editor de video…', launchAt: 0, typeAt: w('type', 'escribe'), typeFor: 1.2, sendAt: w('type', 'video', {dt: .3}), dropAt: 99, y: 440}),
]);
// ---- parte clara en medio
shot('install', 'Instala todo por ti.', {emphasis: {instala: 1, todo: 3}, tone: 'light', transition: PUNCH,
  fx: () => ['Instala', 'todo', 'ti'].map(x => sfx('ding', w('install', x), -19))}, () => [
  S('check-rows', {title: 'Instalando', sub: 'editor de video · instalación', status: 'running', settle: .25, badge: null, popAt: 0, rows: [
    {icon: 'bolt', label: 'Herramientas de video', chip: 'LISTO', tone: 'green', at: w('install', 'Instala')},
    {icon: 'star', label: 'Estilos y efectos', chip: 'LISTO', tone: 'green', at: w('install', 'todo')},
    {icon: 'doc', label: 'Subtítulos y voz', chip: 'LISTO', tone: 'green', at: w('install', 'ti')}]}, LIGHT),
]);
shot('two', 'Paso dos. Dile qué quieres.', {emphasis: {dos: 1, dile: 2, quieres: 3}, transition: PUNCH,
  fx: () => [sfx('key_run', w('two', 'Dile'), -18), sfx('pop', w('two', 'quieres'), -16)]}, () => [
  UI('prompt', {text: 'Haz un video sobre mi app', typeAt: w('two', 'Paso'), typeFor: .9, sendAt: w('two', 'quieres', {dt: .1}), y: 820}),
]);
shot('inputs', 'Un tema, un guion o un video tuyo', {emphasis: {tema: 1, guion: 1, video: 3}, tone: 'light', transition: CUT,
  fx: () => ['tema', 'guion', 'video'].map(x => sfx('pop', w('inputs', x), -15))}, () => [
  S('tile-pool', {title: 'Dale', sub: 'cualquiera de estos', cols: 3, popAt: 0, tiles: [
    {icon: 'icon:star', label: 'Un tema', at: w('inputs', 'tema')}, {icon: 'icon:doc', label: 'Un guion', at: w('inputs', 'guion')}, {icon: 'icon:user', label: 'Un video tuyo', at: w('inputs', 'video')}]}, LIGHT),
]);
shot('phone', 'hablándole a tu teléfono.', {emphasis: {hablándole: 1, teléfono: 3}, tone: 'light', transition: CUT,
  fx: () => [sfx('blip_up', .05, -18), sfx('pop', w('phone', 'teléfono'), -16)]}, () => [
  S('phone-talk', {chipText: 'También sirve', chipAt: w('phone', 'teléfono'), popAt: 0}, LIGHT),
]);
shot('three', 'Paso tres. Planea todo tu video,', {emphasis: {tres: 1, planea: 2, todo: 3}, transition: PUNCH,
  fx: () => [sfx('key_run', w('three', 'Planea'), -20), ...[1, 2, 3].map(k => sfx('tick', w('three', 'Planea') + k * .25, -18))]}, () => [
  UI('worklog', {title: 'Planeando tu video...', label: 'PLAN', doneAt: w('three', 'video', {dt: .3}), done: 'Listo', steps: [
    {label: 'Escribe las escenas', detail: '', at: w('three', 'Paso')}, {label: 'Elige los gráficos', detail: '', at: w('three', 'Planea')},
    {label: 'Los pone al ritmo de tu voz', detail: '', at: w('three', 'todo')}, {label: 'Pone los subtítulos', detail: '', at: w('three', 'video')}]}),
]);
shot('scenes', 'escena por escena,', {emphasis: {escena: 2}, tone: 'light', transition: CUT,
  fx: () => [0, 1, 2, 3].map(k => sfx('swish', .02 + k * .17, -18))}, () => [
  S('scene-deck', {cards: ['Gancho', 'Paso 1', 'Paso 2', 'Cierre'].map((label, i) => ({label, at: .02 + i * .17})), popAt: 0}, LIGHT),
]);
shot('extras', 'con animaciones, subtítulos y efectos de sonido.', {emphasis: {animaciones: 1, subtítulos: 1, efectos: 3}, tone: 'light', transition: CUT,
  fx: () => ['animaciones', 'subtítulos', 'efectos'].map(x => sfx('swish', w('extras', x), -18))}, () => [
  S('doc-burst', {source: 'Tu video', popAt: 0, items: [
    {icon: 'star', title: 'Animaciones', sub: 'en cada escena', at: w('extras', 'animaciones')}, {icon: 'doc', title: 'Subtítulos', sub: 'palabra por palabra', at: w('extras', 'subtítulos')},
    {icon: 'send', title: 'Efectos de sonido', sub: 'en cada golpe', at: w('extras', 'efectos')}]}, LIGHT),
]);
shot('four', 'Paso cuatro. Abre la vista previa,', {emphasis: {cuatro: 1, previa: 3}, tone: 'light', transition: PUNCH,
  fx: () => [sfx('click', w('four', 'Abre'), -15), sfx('whoosh_fast', w('four', 'previa'), -18)]}, () => [
  S('screenshot', {src: SHOT, aspect: SHOT_ASPECT, title: 'Tu plan por escenas', height: 760, zoom: [1, 1.15], from: [0, 0], to: [0, .2], moveFor: 1.4,
    chips: [{text: 'Tu plan por escenas', tone: 'blue', at: w('four', 'previa')}]}, LIGHT),
]);
shot('play', 'mira cómo se ve,', {emphasis: {ve: 3}, transition: CUT,
  fx: () => [sfx('click', w('play', 've', {dt: -.05}), -14), sfx('blip_up', w('play', 've'), -18)]}, () => [
  S('player-scrub', {title: 'Vista previa', playAt: w('play', 've', {dt: -.05}), total: 47, popAt: 0, labels: ['Gancho', 'Paso 1', 'Paso 2', 'Paso 3', 'Cierre']}),
]);
shot('change', 'y deja una nota en la escena que no te guste.', {emphasis: {deja: 1, nota: 3, escena: 1}, tone: 'light', transition: CUT,
  fx: () => [sfx('click', w('change', 'nota'), -14), sfx('pop_hi', w('change', 'nota', {dt: .05}), -17)]}, () => [
  S('timeline-fix', {title: 'Tu video', scenes: ['Gancho', 'Paso 1', 'Paso 2', 'Paso 3', 'Cierre'], change: 'Cambiar', index: 1, markAt: w('change', 'nota'), popAt: 0}, LIGHT),
]);
shot('fixes', 'Arregla solo esa escena.', {emphasis: {arregla: 2, escena: 3}, tone: 'light', transition: CUT,
  fx: () => [sfx('key_run', w('fixes', 'Arregla'), -19), sfx('ding', w('fixes', 'escena'), -14)]}, () => [
  S('timeline-fix', {title: 'Tu video', scenes: ['Gancho', 'Paso 1', 'Paso 2', 'Paso 3', 'Cierre'], change: 'Cambiar', index: 1, markAt: -1, fixAt: w('fixes', 'Arregla'), fixFor: .5, doneAt: w('fixes', 'escena'), seconds: '28', popAt: -1}, LIGHT),
]);
shot('five', 'Paso cinco. Presiona Hacer mi video.', {emphasis: {cinco: 1, presiona: 2, video: 3}, tone: 'light', transition: PUNCH,
  fx: () => [sfx('click', w('five', 'video'), -14), sfx('win', w('five', 'video', {dt: .2}), -16)]}, () => [
  S('submit-button', {title: 'Tu video', fields: ['Guion', 'Voz', 'Escenas', 'Subtítulos'], button: 'Hacer mi video', done: 'Haciéndolo…', lock: 'Tú decides', ai: 'Tu IA', you: 'Tú',
    popAt: 0, fieldStep: .07, blockAt: w('five', 'cinco'), youAt: w('five', 'video')}, LIGHT),
]);
// ---- dark close
shot('face', 'Revisa que ningún texto te tape la cara.', {emphasis: {revisa: 1, texto: 1, cara: 3}, transition: PUNCH,
  fx: () => [sfx('blip_up', w('face', 'Revisa'), -17), sfx('swish', w('face', 'cara', {dt: -.1}), -16), sfx('ding', w('face', 'cara'), -15)]}, () => [
  S('face-scan', {caption: 'PALABRAS GRANDES', scanAt: w('face', 'Revisa'), moveAt: w('face', 'cara', {dt: -.1}), rows: [{label: 'Cara encontrada', at: w('face', 'texto')}, {label: 'Texto fuera de la cara', at: w('face', 'cara')}], popAt: 0}),
]);
shot('note', 'Y si quieres algo distinto, deja una nota.', {emphasis: {distinto: 2, nota: 3}, transition: PUNCH,
  fx: () => [sfx('key_run', w('note', 'quieres'), -18), sfx('whoosh', w('note', 'nota', {dt: .2}), -17), sfx('ding', w('note', 'nota', {dt: .8}), -17)]}, () => [
  S('note-fly', {text: 'haz el gancho más rápido', typeAt: w('note', 'quieres'), typeFor: .8, sendAt: w('note', 'nota', {dt: .05}), target: 'Escena 1', done: 'Listo', popAt: 0}),
]);
shot('director', 'Ahora tú diriges.', {emphasis: {diriges: 3, ahora: 1}, transition: PUNCH,
  fx: () => [sfx('punch', w('director', 'diriges'), -14)]}, () => [
  S('clapper', {role: 'DIRECCIÓN', name: 'TÚ', scene: 'ESCENA 1', snapAt: w('director', 'diriges'), popAt: 0}),
]);
shot('editor', 'No editas.', {emphasis: {no: 1, editas: 3}, transition: CUT,
  fx: () => [sfx('glitch', w('editor', 'editas', {dt: -.05}), -16), sfx('thump', w('editor', 'editas', {dt: .45}), -16)]}, () => [
  S('timeline-kill', {title: 'Línea de edición', tracks: ['Video', 'Subtítulos', 'Música', 'Sonido'], killAt: w('editor', 'editas', {dt: -.05}), popAt: 0}),
]);
shot('cta', 'Comenta VIDEO y te mando la liga.', {emphasis: {video: 3, liga: 1}, transition: PUNCH,
  fx: () => [sfx('key_run', w('cta', 'Comenta'), -20), sfx('whoosh_fast', w('cta', 'y'), -17), sfx('ding', w('cta', 'mando'), -15)]}, () => [
  S('comment-cta', {title: 'Comentarios', word: 'VIDEO', reply: '¡Listo! Revisa tus mensajes', popAt: 0, typeAt: w('cta', 'Comenta'), sendAt: w('cta', 'y'), replyAt: w('cta', 'mando')}),
]);

const storyboard = {
  title: 'Tu IA ya puede editar tus videos gratis (cómo se usa)',
  theme: 'minimal',
  format: {width: 1080, height: 1920, fps: 30},
  // subtítulos en una línea arriba, key words bold / serif / on a blue highlight (emphasis 1/2/3)
  captions: 'top-line',
  captionPlacement: 'fixed',
  lead: 0,
  // el hongo narrador abajo a la izquierda (library/_shared/presenters)
  presenter: {name: 'mushroom', x: 220, height: 460, bottom: -20, room: .8},
  // voz local gratis en español (Kokoro em_alex); npm run voice faceless-ai-voice escribe voice/
  voice: {provider: 'kokoro', voice: 'em_alex', speed: 1.1},
  // no music bed ships with the project: add your own to library/_shared/music and name it here (music: {name, start})
  sections: [
    {id: 'hook', title: 'Gancho', shots: ['hook', 'how', 'skip', 'skipped'], job: 'hook'},
    {id: 'steps', title: 'Cinco pasos', shots: ['one', 'chatgpt', 'type', 'install', 'two', 'inputs', 'phone', 'three', 'scenes', 'extras', 'four', 'play', 'change', 'fixes', 'five', 'face', 'note'], job: 'demo'},
    {id: 'ask', title: 'Cierre y llamado', shots: ['director', 'editor', 'cta'], job: 'ask'},
  ],
  shots,
};
writeFileSync(join(dir, 'storyboard.json'), JSON.stringify(storyboard, null, 1) + '\n');
console.log(`storyboard.json: ${shots.length} shots${voice ? ' (timed from voice/voice.json)' : ' (estimated timing)'}`);
