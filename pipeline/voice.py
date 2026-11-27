"""Stage 1b: narrate a storyboard with the free local Kokoro voice.
Writes projects/<name>/voice/<shot>.wav and voice/voice.json (durations + word timings).
Run through `npm run voice <project>`; no network or paid call is made.
"""
import hashlib, json, re, sys
from pathlib import Path
import numpy as np
import soundfile as sf
import onnxruntime as ort
from kokoro_onnx import Kokoro
from phonemizer import phonemize

project, models = Path(sys.argv[1]), Path(sys.argv[2])
storyboard = json.loads((project / 'storyboard.json').read_text(encoding='utf-8'))
from settings import settings as user_settings
settings = {'provider': 'kokoro', 'voice': 'af_maple' if user_settings().get('language') == 'en' else 'em_alex', 'speed': 1.0, **(storyboard.get('voice') or user_settings().get('voice') or {})}
settings.setdefault('lang', 'es-419' if settings['voice'][:1] == 'e' else 'en-us')          # em_alex, ef_dora, em_santa: español de Latinoamérica
if settings['provider'] != 'kokoro':
    sys.exit(f"Only the local 'kokoro' voice is wired into the pipeline so far (storyboard asks for '{settings['provider']}').")
out = project / 'voice'; out.mkdir(exist_ok=True)
index_file = out / 'voice.json'
previous = json.loads(index_file.read_text()) if index_file.exists() else {}
# Diccionario de pronunciación (solo voces en español): pipeline/pronunciacion.json, palabra -> fonemas IPA.
# Sin él, espeak lee las palabras en inglés letra por letra en español (Claude -> «cla-u-de»). Con él, Claude -> klˈod.
lexicon_file = Path(__file__).resolve().parent / 'pronunciacion.json'
lexicon = {}
if settings['lang'].startswith('es') and lexicon_file.exists():
    lexicon = {k.lower(): v for k, v in json.loads(lexicon_file.read_text(encoding='utf-8')).items() if not k.startswith('_')}
settings['pronunciation'] = hashlib.sha1(json.dumps(lexicon, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:10] if lexicon else None
same_voice = all(previous.get(k) == settings[k] for k in ('provider', 'voice', 'speed', 'lang', 'pronunciation'))

options = ort.SessionOptions(); options.intra_op_num_threads = 4
maple = settings['voice'] in np.load(models / 'voices-v1.1-zh.bin')          # las voces en inglés viven en otro modelo
model, voices, config = ('kokoro-v1.1-zh.onnx', 'voices-v1.1-zh.bin', 'config.json') if maple else ('kokoro-v1.0.onnx', 'voices-v1.0.bin', 'config-v1.0.json')
session = ort.InferenceSession(str(models / model), sess_options=options, providers=['CPUExecutionProvider'])
kokoro = Kokoro.from_session(session, str(models / voices), vocab_config=str(models / config))

LETTERS = r'\wáéíóúüñÁÉÍÓÚÜÑ'
def phonemes_of(text):
    raw = phonemize(text, language=settings['lang'], preserve_punctuation=True, with_stress=True).strip()
    return raw.replace('ɚ', 'əɹ').replace('ɝ', 'ɜːɹ').replace('ɐ', 'ə').replace('ɬ', 'l')

def say(text):
    """Fonemas de la frase, con las palabras del diccionario dichas como dice pronunciacion.json."""
    raw = phonemes_of(text)
    words = text.split()
    hits = [i for i, w in enumerate(words) if re.sub(f'[^{LETTERS}]', '', w).lower() in lexicon]
    if not hits: return raw
    found = raw.split(' ')
    if len(found) == len(words):        # una palabra de fonemas por palabra escrita: cambia solo esas
        for i in hits:
            edge = re.match(r'^(\W*).*?(\W*)$', found[i]); found[i] = edge.group(1) + lexicon[re.sub(f'[^{LETTERS}]', '', words[i]).lower()] + edge.group(2)
        return ' '.join(found)
    # espeak juntó o partió palabras (números, siglas): fonemiza por tramos entre las palabras del diccionario
    out, run = [], []
    for i, w in enumerate(words):
        if i in hits:
            if run: out.append(phonemes_of(' '.join(run))); run = []
            punct = re.match(rf'^[^{LETTERS}]*[{LETTERS}]+(.*)$', w).group(1)
            out.append(lexicon[re.sub(f'[^{LETTERS}]', '', w).lower()] + punct)
        else: run.append(w)
    if run: out.append(phonemes_of(' '.join(run)))
    return ' '.join(out)

def spread(tokens, duration):
    """Fallback timing: share the real duration between words by letter count."""
    weights = [len(t) + 2 for t in tokens]; total = sum(weights); at = 0.0; words = []
    for token, weight in zip(tokens, weights):
        end = at + duration * weight / total; words.append({'text': token, 'start': round(at, 3), 'end': round(end, 3)}); at = end
    return words

shots = {}
for shot in storyboard['shots']:
    text = (shot.get('narration') or '').strip()
    if not text: continue
    old = previous.get('shots', {}).get(shot['id'])
    if same_voice and old and old['text'] == text and (out / old['file']).exists():
        shots[shot['id']] = old; print(f"  {shot['id']}: unchanged, kept"); continue
    phones = ''.join(c for c in say(text) if c in kokoro.tokenizer.vocab)
    audio, rate, timings = kokoro.create_timed(phones, voice=settings['voice'], speed=settings['speed'], lang=settings['lang'], is_phonemes=True, sentence_pause=.12, clause_pause=.05)
    duration = len(audio) / rate
    # Group phoneme timings into words at the spaces the model actually spoke.
    words, group = [], []
    for t in [*timings, None]:
        if t is not None and t.phoneme != ' ': group.append(t); continue
        spoken = [p for p in group if p.phoneme not in '.,!?;:…¿¡—"']
        if spoken: words.append({'start': round(float(spoken[0].start), 3), 'end': round(float(spoken[-1].end), 3)})
        group = []
    tokens = text.split()
    if len(words) == len(tokens):
        for word, token in zip(words, tokens): word['text'] = token
        timing = 'model'
    else:
        words, timing = spread(tokens, duration), 'spread'
    file = f"{shot['id']}.wav"
    sf.write(out / file, audio, rate, subtype='PCM_16')
    shots[shot['id']] = {'text': text, 'file': file, 'duration': round(duration, 3), 'timing': timing, 'words': words}
    print(f"  {shot['id']}: {duration:.2f}s, {len(words)} words ({timing} timing)", flush=True)

index_file.write_text(json.dumps({**settings, 'shots': shots}, indent=2) + '\n')
print(f"Narrated {len(shots)} shots with Kokoro {settings['voice']} -> {out.name}/")
