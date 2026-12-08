# Antigravity AI Office

Panel visual en tiempo real con estética de **oficina isométrica 2D estilo *The Office*** empaquetado como **Plugin + MCP App oficial de Antigravity**. Vigila automáticamente tus sesiones locales y muestra a tus agentes y subagentes trabajando en vivo sin encender ningún servidor manual.

## Zonas de tu oficina

1. **Escritorio Principal (`Antigravity`)** — Orquestador principal en oficina de gerencia con partición de vidrio.
2. **Ala Odoo ERP** — Agentes `browser` especializados en QA, auditoría, reportes y finanzas.
3. **Ala Redes / Cisco** — `analista_en_vivo`, `ejecutor_sandbox` y `revisor_tecnico` junto al rack de switches.
4. **Rincón Creativo** — `Generador de Imágenes` (`generate_image`) con caballete y estudio visual.

## Funciones principales

- **Modo Mini-Widget y Vista Expandida**: alterna en 1 clic entre una barra compacta para programar sin distracciones y la oficina isométrica completa.
- **Lectura en vivo de `transcript.jsonl`**: vigila automáticamente:
  - Windows: `C:\Users\<TU_USUARIO>\.gemini\antigravity\brain\<conversation-id>\.system_generated\logs\transcript.jsonl`
  - macOS / Linux: `~/.gemini/antigravity/brain/<conversation-id>/.system_generated/logs/transcript.jsonl`
  - Opcionalmente también `antigravity-ide` y `antigravity-cli` (activado por defecto en ⚙ Carpetas).
- **Estados visuales en vivo**:
  - **Trabajando**: personaje tecleando + monitor encendido + burbuja flotante con la herramienta/acción actual.
  - **En espera / Café (`idle`)**: taza de café humeante en el escritorio.
  - **Alerta (`error`)**: baliza roja pulsante + pantalla de error + detalle del fallo en el inspector.
- **Inspector de conversación**: haz clic en cualquier agente o escritorio para ver el título, resumen, herramienta activa, subagentes invocados (`define_subagent` / `invoke_subagent`) y los últimos pasos del transcript.
- **Modo Simulador Demo**: botón integrado para previsualizar toda la oficina animada aunque no haya conversaciones corriendo en ese momento.

## Instalación nativa en Antigravity (Windows / macOS / Linux)

El repositorio ya incluye los artefactos compilados en `dist/` (`dist/server.mjs` y `dist/office.html`), y `mcp_config.json` usa `"command": "node"` (el runtime de Node.js integrado en Antigravity), por lo que **no necesitas instalar dependencias ni levantar procesos manualmente**.

```powershell
# 1. Clona tu repositorio en tu PC (Windows)
git clone <URL_DE_TU_REPO_GITHUB>
cd antigravity-ai-office

# 2. Valida el manifiesto del plugin
agy plugin validate --strict .

# 3. Instala el plugin en Antigravity
agy plugin install .
```

### Cómo abrirlo en el panel lateral

Una vez instalado:
1. El servidor MCP `ai-office_office` se inicia automáticamente cada vez que abres Antigravity.
2. Abre la oficina en el **panel lateral** desde `+ → Plugins → AI Office`, desde `Overview → Plugins`, o escribiendo `/ai-office` en cualquier chat.
3. También puedes abrirla a pantalla completa desde **Plugins** en la barra lateral izquierda (`global` entrypoint).

## Desarrollo y compilación

```bash
npm install
npm run typecheck
npm run build
npm test
```

## Estructura del plugin

```text
antigravity-ai-office/
├── plugin.json                 # Manifiesto oficial (schema v1)
├── mcp_config.json             # Servidor stdio usando ${PLUGIN_ROOT} y ${PLUGIN_DATA}
├── assets/logo.svg             # Ícono cuadrado 1:1 (Light & Dark)
├── skills/ai-office/SKILL.md   # Comando /ai-office
├── src/
│   ├── server/                 # Servidor MCP, watcher transcript.jsonl, clasificador y simulador
│   └── ui/                     # Escena isométrica 2D, mini-widget, inspector y puente ext-apps
├── scripts/build.mjs           # Genera dist/office.html (singlefile) y dist/server.mjs
├── dist/                       # Artefactos listos para ejecución directa
└── tests/                      # Pruebas unitarias e integración MCP stdio
```
