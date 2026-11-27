"""Stage 1b (opcional, gratis y local): narra un storyboard con una voz Piper de México (es_MX).
NO es la voz por defecto: solo corre si el storyboard pide "voice": {"provider": "piper", "voice": "es_MX-claude-high"}.
Escribe projects/<name>/voice/<shot>.wav y voice/voice.json (duraciones + tiempos por palabra), igual que voice.py.
Los tiempos por palabra salen de las alineaciones de fonemas del propio modelo (piper-tts >= 1.3, include_alignments).
Las palabras en inglés se dicen como en México con pipeline/pronunciacion.json (fonemas IPA, p. ej. Claude -> klˈod).

  python voice_piper.py <project dir> <piper models dir>

Motor: piper-tts (OHF-Voice/piper1-gpl, GPL-3.0). Voces: es_MX-claude-high (dataset Apache-2.0) y es_MX-ald-medium
(dataset Unlicense), de huggingface.co/rhasspy/piper-voices. Sin cuenta, sin llave, sin red al narrar.
"""
import json, re, sys
from pathlib import Path
import numpy as np
import soundfile as sf
from piper import PiperVoice
from piper.config import SynthesisConfig

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'pipeline'))
from settings import settings as user_settings
project, models = Path(sys.argv[1]), Path(sys.argv[2])
storyboard = json.loads((project / 'storyboard.json').read_text(encoding='utf-8'))
settings = {'provider': 'piper', 'voice': 'es_MX-claude-high', 'speed': 1.0, **(storyboard.get('voice') or user_settings().get('voice') or {})}
settings.setdefault('lang', 'es-419')
model = models / f"{settings['voice']}.onnx"
if not model.exists(): sys.exit(f'No está la voz Piper {model.name} en {models}. Bájala con: python -m piper.download_voices --data-dir {models} {settings["voice"]}')
lexicon_file = ROOT / 'pipeline' / 'pronunciacion.json'
lexicon = {k.lower(): v for k, v in json.loads(lexicon_file.read_text(encoding='utf-8')).items() if not k.startswith('_')} if lexicon_file.exists() else {}
out = project / 'voice'; out.mkdir(exist_ok=True)
index_file = out / 'voice.json'
previous = json.loads(index_file.read_text()) if index_file.exists() else {}
import hashlib
settings['pronunciation'] = hashlib.sha1(json.dumps(lexicon, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:10] if lexicon else None
same_voice = all(previous.get(k) == settings[k] for k in ('provider', 'voice', 'speed', 'lang', 'pronunciation'))
voice = PiperVoice.load(model, include_alignments=True)
speed = float(settings['speed'])
syn = SynthesisConfig(length_scale=voice.config.length_scale / speed) if speed != 1.0 else None   # más rápido = frases más cortas
PUNCT = set('.,!?;:…¿¡—"()')
SILENT = {' ', '^', '$', '_'}


def with_lexicon(text):
    """Cambia cada palabra del diccionario por sus fonemas [[...]] (Piper los usa tal cual)."""
    if not lexicon: return text
    # La puntuación que sigue va dentro del bloque: Piper no deja espacio ni pausa entre un bloque y «, sigue».
    pattern = r'(?<![\wáéíóúñü])(' + '|'.join(re.escape(w) for w in sorted(lexicon, key=len, reverse=True)) + r')(?![\wáéíóúñü])([.,!?;:…]*)'
    return re.sub(pattern, lambda m: '[[' + lexicon[m.group(1).lower()] + m.group(2) + ']]', text, flags=re.I)


def spread(tokens, duration):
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
    chunks = list(voice.synthesize(with_lexicon(text), syn_config=syn, include_alignments=True))
    rate = chunks[0].sample_rate
    audio = np.concatenate([c.audio_float_array for c in chunks])
    duration = len(audio) / rate
    words, group, at = [], None, 0
    if all(c.phoneme_alignments for c in chunks):
        for c in chunks:
            for a in c.phoneme_alignments:
                start, end = at / rate, (at + a.num_samples) / rate; at += a.num_samples
                if a.phoneme in SILENT or a.phoneme in PUNCT:
                    if group: words.append({'start': round(group[0], 3), 'end': round(group[1], 3)}); group = None
                    continue
                group = [group[0] if group else start, end]
        if group: words.append({'start': round(group[0], 3), 'end': round(group[1], 3)})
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
print(f"Narrated {len(shots)} shots with Piper {settings['voice']} -> {out.name}/")
