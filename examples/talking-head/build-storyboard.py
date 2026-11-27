#!/usr/bin/env python3
"""Escribe storyboard.json del ejemplo talking-head (entra y sale del mundo GTA6). Edita este archivo, no el JSON:
    python3 projects/talking-head/build-storyboard.py      (después de cp -R examples/talking-head projects/talking-head)
Cada momento se ancla a una palabra dicha: 'palabra' (la primera vez), ('palabra', n) (la n-ésima) o un número (segundos).
Los tiempos se escriben sobre el corte antes de los recortes del editor; apply_trims (pipeline/trims.py) los mueve
después, así que volver a correrlo conserva los recortes.
"""
import json, os, re, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'pipeline'))
from trims import apply_trims
DURACION = 41.467          # el corte limpio (edit/clean.mp4) antes de los recortes

def _n(t): return re.sub(r"[^\wáéíóúüñ]", '', t.lower())

def armar(proyecto, r):
    P = Path(proyecto)
    fuente = P / 'edit' / 'before-trims' / 'words.json'
    words = json.loads((fuente if fuente.exists() else P / 'words.json').read_text(encoding='utf-8'))['words']
    sb = {'footage': {'file': 'footage.mp4', 'duration': DURACION}}
    dur = sb['footage']['duration']
    def at(a, dt=0):
        if isinstance(a, (int, float)): return round(a + dt, 3)
        w, k = (a, 1) if isinstance(a, str) else a
        seen = 0
        for x in words:
            if _n(x['text']) == _n(w):
                seen += 1
                if seen == k: return round(x['start'] + dt, 3)
        raise SystemExit(f'{proyecto}: no dice «{w}» (#{k})')
    out = {'title': r['title'], 'theme': r['theme'], **({'captions': r['captions']} if r.get('captions') else {}), 'footage': sb['footage'],
           'layouts': [], 'zooms': [], 'effects': [], 'transitions': [], 'overlays': [], 'captionTrack': []}
    if r.get('look'): out['footage'] = {**sb['footage'], 'look': r['look']}
    for a, lay in r.get('layouts', []): out['layouts'].append({'at': max(0, at(a, -.05)) if a != 0 else 0, **lay, **({'ramp': 0} if a == 0 else {})})
    for a, b, scale in r.get('zooms', []): out['zooms'].append({'start': at(a), 'end': at(b), 'scale': scale, 'rampIn': 0, 'rampOut': .12})
    for e in r.get('effects', []):
        name, a, secs = e[:3]; props = e[3] if len(e) > 3 else {}; extra = e[4] if len(e) > 4 else {}
        s = max(0, at(a, -.05)); item = {'name': name, 'at': s, 'seconds': secs, 'amount': extra.pop('amount', 1), 'where': extra.pop('where', 'all'), **extra}
        if props: item['props'] = props
        out['effects'].append(item)
        if item.get('hideCaptions'): item.pop('hideCaptions'); out['captionTrack'].append({'start': s, 'end': round(s + secs, 3), 'hide': True})
    for o in r.get('overlays', []):
        piece, a, b = o[:3]; props = o[3] if len(o) > 3 else {}; extra = dict(o[4]) if len(o) > 4 else {}
        s = max(0, at(a, -.08)); e = min(dur, round(s + b, 3) if isinstance(b, (int, float)) else at(b))      # b: palabra donde termina, o segundos que dura
        hide = extra.pop('hideCaptions', False)
        item = {'piece': piece, 'start': s, 'end': e, **extra}
        if props: item['props'] = props
        out['overlays'].append(item)
        if hide: out['captionTrack'].append({'start': max(0, round(s - .3, 3)), 'end': min(dur, round(e + .35, 3)), 'hide': True})      # el gráfico tarda en irse
    for a, b, style in r.get('captionStyles', []): out['captionTrack'].append({'start': at(a), 'end': at(b), 'style': style})
    out['captionTrack'].sort(key=lambda x: x['start'])
    for k in ('captionTrack', 'zooms', 'transitions'):
        if not out[k]: out.pop(k)
    out = apply_trims(out, str(P))
    (P / 'storyboard.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f"{proyecto}: {len(out['overlays'])} gráficos, {len(out['effects'])} efectos, {len(out['layouts'])} encuadres")

CARD = {'x': 40, 'y': 330, 'width': 1000, 'height': 1500, 'radius': 36, 'ramp': .25, 'backdrop': 'blur'}
ABAJO = {'to': 'bottom', 'ramp': .3}
PLENO = {'x': 0, 'y': 300, 'width': 1080, 'height': 1620, 'radius': 0, 'ramp': 0, 'backdrop': '#1b0f24'}
LADO = {'x': 90, 'y': 380, 'width': 900, 'height': 1300, 'rotate': -2, 'radius': 30, 'shadow': 1, 'ramp': .3, 'backdrop': 'blur'}
R = dict(title='Escribe lo que quieres (dentro y fuera de GTA6)', theme='gta6', captions='panel-pop',
  layouts=[(0, PLENO), ('hazme', ABAJO), ('En', CARD), ('resultado', ABAJO), ('ahí', CARD), ('Claude', LADO), ('Blender', PLENO), ('Luego', CARD),
           ('Corre', PLENO), ('escuela', ABAJO), ('algún', ABAJO), ('detienes', ABAJO), ('lujo', ABAJO)],
  zooms=[('Codex', 'misma', 1.1), ('camino', 'detienes', 1.15)],
  effects=[('gta6_poster', 0, 2.3, {'text': 'ESCRIBE LO|QUE QUIERES', 'label': 'CARGANDO'}, {'hideCaptions': True}),
           ('cel_shade', 'Blender', 3.0, {}, {'amount': .85}), ('sunset_grade', 'Blender', 3.0, {}, {'amount': .8}),
           ('cop_lights', 'Corre', 1.4, {}, {'amount': .9}), ('pop_flash', 'escuela', .3, {}, {'amount': .8})],
  overlays=[('overlays/terminal', 'hazme', 'reservar', {'open': True, 'command': 'hazme una página web sencilla para una empresa de limpieza', 'file': '', 'reply': 'Haciendo tu página…', 'typeAt': .1, 'typeFor': 1.6, 'sendAt': 2.6, 'dropAt': 99, 'y': 230, 'h': 640, 'size': 33}, {'theme': 'ui/claude', 'hideCaptions': True}),
            ('text/keyword-slam', 'resultado', 'llegar', {'word': 'EL RESULTADO', 'kicker': 'No los pasos', 'y': 520}),
            ('three/palm-horizon', 'Blender', 3.0, {}, {'behind': 'person'}),
            ('panels/location', 'Codex', 1.8, {'place': 'Hecho con Codex', 'line': 'MISMA IDEA', 'y': 1240}),
            ('three/reel-billboards', 'Luego', 'Corre', {'images': [f'/projects/talking-head/assets/reels/0{i}.jpg' for i in range(1, 6)], 'speed': 30}, {'behind': 'person'}),
            ('three/cop-chase', 'Corre', 1.4, {}, {'behind': 'person'}),
            ('panels/list', 'plataforma', 'física', {'title': 'Una escuela', 'items': ['ALUMNOS', 'CURSOS', 'VIDEOS'], 'x': 70, 'y': 330, 'w': 700}),
            ('overlays/screen-scroll', 'algún', 'detienes', {'src': '/projects/talking-head/assets/storyboard-page-gta6.png', 'imgWidth': 1080, 'imgHeight': 5200, 'from': 0, 'to': 1400, 'url': 'localhost:4600/pipeline/storyboard', 'title': 'Plan por escenas'}, {'theme': 'ui/reel-kit', 'hideCaptions': True}),
            ('panels/bubble', 'detienes', 1.6, {'text': '¡DETENTE!', 'x': 110, 'y': 260, 'w': 640, 'size': 96, 'tail': [560, 720]}),
            ('panels/stamp', 'lujo', 1.4, {'text': 'DE LUJO', 'sub': 'COMO APPLE', 'y': 520}, {'hideCaptions': True})])
armar(HERE, R)
