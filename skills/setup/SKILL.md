---
name: setup
description: Set up ContentSkills on this computer. Triggers on "setup contentskills", "set up contentskills", "install contentskills", "set me up". The repository is https://github.com/jkaraml/edita-tus-videos-con-ia. En español - instálalo, instala el editor de video, configúralo, prepara todo.
allowed-tools: Bash, Read, Write, Glob
---

> **Idioma:** responde y escribe en el idioma del usuario. Si escribe en español, usa español de México (tú, nunca vos), también en guiones, textos en pantalla y publicaciones.

# Set up ContentSkills

ContentSkills is one repository: **https://github.com/jkaraml/edita-tus-videos-con-ia**. It holds the video pipeline
(faceless videos and talking-head edits, rendered on this computer) and the writing skills (brand brief, post writer,
grader, hooks, repurpose, scheduler).

1. Find the folder. If the current folder is the repository (it has `AGENTS.md` and `pipeline/setup.mjs`), use it.
   Otherwise look for `~/contentskills`; if it is not there, clone it:
   `git clone https://github.com/jkaraml/edita-tus-videos-con-ia ~/contentskills`
2. Check the three tools and install what is missing (ask before installing): `node --version` (22 or newer),
   `ffmpeg -version`, `uv --version`.
3. In the folder, run `npm run setup`. It downloads the voice and video tools (about 1.8 GB) into `.tools/` and is safe
   to run again.
4. Run `npm run link` and open the address it prints: that is the dashboard.
5. Tell the user to open Claude Code in that folder for video work, and that they can now say things like
   "make a faceless video about …" or "edit this video".
6. Añade una línea: «La voz gratis suena con acento; si tienes ElevenLabs, dime: Cambia la voz a mi voz de ElevenLabs
   en español». Qué hacer cuando lo pida: AGENTS.md, sección Voice. Ninguna llave se pega en el chat: va en un archivo
   que el agente crea y le abre (`.env.local`; la de kie.ai en `skills/generate/.env`).

The folder's `AGENTS.md` has the full instructions; read it before making a video.
