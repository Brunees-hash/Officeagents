---
name: creador-videos
description: >-
  Crear, editar, animar y producir videos (MP4, WebM, GIF, reels, shorts, demos,
  presentaciones animadas, motion graphics y storyboards). Usar SIEMPRE que el
  usuario pida crear o editar un video y delegar la ejecución al subagente
  generador-imagenes del Rincón Creativo en lugar de ejecutarlo en el
  orquestador principal.
---

# Creador de Videos — Rincón Creativo (`generador-imagenes`)

## Regla de delegación (para el Orquestador Principal)
Si eres el orquestador principal (`Antigravity`) y el usuario solicita **crear, editar, animar o producir un video**:
1. **NO** produzcas el video directamente en el Escritorio Principal.
2. Delega inmediatamente la tarea al subagente **`generador-imagenes`** usando `invoke_subagent` (pasándole tema, duración objetivo, formato/aspecto `16:9` / `9:16` / `1:1`, estilo visual y carpeta de salida).
3. Supervisa el entregable final y presenta al usuario la ruta del video generado y un resumen breve.

## Flujo de producción audiovisual (para `generador-imagenes`)
1. **Brief y Storyboard**:
   - Define objetivo, duración, relación de aspecto (`16:9` horizontal, `9:16` vertical reel/short, o `1:1`), resolución (`1920x1080` / `1080x1920` / `1280x720`), FPS (`30` o `60`) y una tabla corta de escenas (tiempo, visual, texto en pantalla, transición).
2. **Generación de Assets Visuales**:
   - Usa `generate_image` con la relación de aspecto correcta para crear fondos, ilustraciones clave o fotogramas consistentes con la identidad visual solicitada.
   - Reutiliza tipografía y paleta coherente entre escenas.
3. **Renderizado y Ensamblado**:
   - Selecciona la herramienta más adecuada instalada en el entorno:
     - **`ffmpeg`** (recomendado por velocidad y control): concatenación de escenas, efecto Ken Burns (`zoompan`), crossfades (`xfade`), superposición de textos/subtítulos (`drawtext` / `.srt`), música/voz y exportación `H.264 + yuv420p` (`-pix_fmt yuv420p -movflags +faststart`) compatible con Windows, WhatsApp y navegadores.
     - **Python (`moviepy` / `pillow` / `opencv`)** o **Node (`remotion` / HTML5 Canvas + `ffmpeg`)** cuando se requieran gráficos animados, tipografía cinética o animaciones programáticas complejas.
4. **Control de Calidad**:
   - Verifica que el archivo final exista, tenga tamaño > 0 y duración/resolución esperadas (`ffprobe` si está disponible).
   - Entrega la ruta exacta del video final (`.mp4` / `.webm` / `.gif`) y ofrece ajustes de ritmo, texto o música.
