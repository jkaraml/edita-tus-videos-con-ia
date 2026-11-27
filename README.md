# Editor de video para Claude Code y Codex

Le das tu video hablado a tu agente. Corta pausas y tomas repetidas, pone subtítulos y gráficos, te enseña el plan por
escenas y, cuando lo apruebas, hace el video. También hace videos sin cámara con voz en español. Todo corre en tu computadora.

Versión modificada (2026-11-25), AGPL-3.0: ver `AVISO-VERSION-MODIFICADA.md`. [English](docs/en/README.md)

## Instalar

Pídele a tu agente:

```text
Instala este editor de video: https://github.com/jkaraml/edita-tus-videos-con-ia
```

O abre esta carpeta en Claude Code o Codex y di **instálalo**. Necesita Node 22 o más nuevo, FFmpeg y uv. Descarga cerca de 1.8 GB.

## Usarlo

| Para | Di |
| --- | --- |
| Editar un video | `edita este video` (arrástralo al chat) |
| Hacer un video sin cámara | `haz un video sin cámara sobre este tema: …` |
| Usar un estilo | `edita este video con el estilo editorial` |
| Copiar el ritmo de una referencia | `edita este video con este estilo: <liga o archivo>` |
| Agregar un efecto | `pon las ventanas flotantes detrás de mí` |
| Abrir el tablero | `abre mi tablero` |
| Escribir un guion | `escribe un guion de 30 segundos sobre …` |
| Publicar (opcional, con cuenta de Blotato) | `programa este post` |

1. **Pide.** 2. **Aprueba el plan:** escribe notas en las escenas y presiona **Hacer mi video**. 3. **Corrige** en la página
de revisión: elige una escena, escribe qué cambiar y presiona **Arreglar ahora** (usa Claude Code) o **Guardar nota**.
4. **Terminar video ✓** lo descarga.

El tablero suele estar en http://localhost:4600/dashboard/ . Salida vertical 9:16. Más en [docs/GUIDE.md](docs/GUIDE.md) y
[docs/REFERENCE.md](docs/REFERENCE.md) (técnico, en inglés).
