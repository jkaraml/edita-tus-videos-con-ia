# Editor de video: guion paso a paso (video sin cámara)

Datos tomados de README.md, docs/GUIDE.md y AGENTS.md de esta versión.

## Guion

Tu IA ya puede editar todos tus videos gratis.
Así es como lo uso. Y el paso que hace que tus videos se vean bien es el que casi todos se saltan.
Paso uno. Abre Claude Code, o Codex, y escribe: instala este editor de video. Instala todo por ti.
Paso dos. Dile qué quieres. Un tema, un guion o un video tuyo hablándole a tu teléfono.
Paso tres. Planea todo tu video, escena por escena, con animaciones, subtítulos y efectos de sonido.
Paso cuatro. Abre la vista previa, mira cómo se ve, y deja una nota en la escena que no te guste. Arregla solo esa escena.
Paso cinco. Presiona Hacer mi video. Revisa que ningún texto te tape la cara. Y si quieres algo distinto, deja una nota.
Ahora tú diriges. No editas.
Comenta VIDEO y te mando la liga.

En pantalla del paso uno: «Instala este editor de video: https://github.com/jkaraml/edita-tus-videos-con-ia» escrito en la caja del chat.

## Revisión de datos
- Gratis: la voz, la transcripción y el video corren en tu computadora (README, «Todo corre en tu computadora»).
- Entradas: AGENTS.md, «From a topic or script» y «From footage (a talking head)».
- Plan por escenas: vista previa, nota por escena y botón «Hacer mi video».
- «Arregla solo esa escena»: `npm run patch` rehace solo esa sección; el reloj de la escena muestra 28 s, lo que tardó en una Mac de prueba.
- Revisión de calidad: `npm run qa` falla si un subtítulo tapa la cara.
- Sin música: el proyecto no trae música.
