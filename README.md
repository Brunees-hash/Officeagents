# Antigravity AI Office (`Officeagents`)

Panel visual en tiempo real con estética de **oficina 2D Pixel Art estilo *The Office* (Dunder Mifflin Scranton)** empaquetado como **Plugin + MCP App oficial de Antigravity**, con tus **subagentes personalizados incluidos**.

## Agentes incluidos en `agents/`

Al instalar este plugin en Antigravity, se registran automáticamente tanto la **Oficina 2D Pixel Art** como los siguientes agentes especializados (además de detectar automáticamente cualquier otro agente `.md` que tengas en `~/.gemini/config/agents/` o `.agents/agents/`):

| Agente (`agents/*.md`) | Zona en Dunder Mifflin | Rol principal |
| --- | --- | --- |
| `Antigravity` *(principal)* | **Escritorio Principal (Gerencia)** | Orquestador principal en oficina con persianas y trofeo Dundie |
| `analista-en-vivo` (`analista_en_vivo`) | **Ala Redes / Cisco** | Telemetría en vivo, BGP/OSPF/WAN y syslog Cisco IOS-XE / NX-OS |
| `ejecutor-sandbox` (`ejecutor_sandbox`) | **Ala Redes / Cisco** | Laboratorio Sandbox, validación VLAN/subredes y playbooks Netmiko |
| `revisor-tecnico` (`revisor_tecnico`) | **Ala Redes / Cisco** | Auditoría de seguridad, ACLs, hardening CIS y dictamen de cambios |
| `odoo-qa-auditor` (`Browser QA Odoo`) | **Contabilidad · Ala Odoo ERP** | QA funcional, flujos `account.move`, permisos `ir.rule` y pruebas web |
| `odoo-finanzas` (`Browser Finanzas`) | **Contabilidad · Ala Odoo ERP** | Reportes financieros, libro mayor, impuestos y conciliación bancaria |
| `generador-imagenes` | **Rincón Creativo** | Diseño visual, generación de imágenes, mockups UI, banners y creación/edición de videos (`skills/creador-videos`) |
| *(dinámico)* | **Anexo · Automatizaciones** | Aparece debajo de Ala Odoo ERP **solo cuando existen automatizaciones activas** (`mail`, `erp`, `network`, `code`, `calendar`) |

## Novedades v1.5.0 & Vida en vivo en la oficina (60 FPS + Pathfinding)

- **Soporte completo `/swarm` y refuerzos paralelos (`🐝`)**: detecta `swarm` (`add` / `n` / `tasks` / `kill`) y `swarm_wait` en tiempo real, despertando escritorios libres o sumando agentes Swarm y refuerzos con mini-laptops iluminadas alrededor de la **Sala de Juntas** y hot-desks de cada ala sin amontonarse en Gerencia.
- **Estacionamiento Exterior con Puerta-Interruptor & Menú `⚙️ Acciones ▾`**: haz clic en la **puerta principal** (ícono `🚗` / `🏢`) para expandir o cerrar el estacionamiento exterior con cielo dinámico (sol/luna, nubes, lluvia, cerca y arbustos), autos con faros/alarma y la **moto de delivery** desde donde el repartidor camina por la vereda hasta la puerta; barra superior limpia con controles agrupados en `⚙️ Acciones ▾` y scroll horizontal fluido sin rebotes.
- **Centro de Mando Interactivo (`⚡ Convocar`, `⏰ Automatizaciones`, `📊 Reporte` y Buscador)**: plantillas rápidas de convocación, gestor visual del Anexo de Automatizaciones con próximo disparo cron (`UTC-4 BO`), reporte diario con **Empleado del Mes** y copia en Markdown, etiquetas de proyecto/workspace, salud de contexto y habilidades activas.
- **Modo Eco (`15 FPS` en reposo) + Streaming SSE + Diagnóstico de Salud**: consumo mínimo cuando la oficina está tranquila, notificaciones de escritorio opcionales y sonido ambiental suave Web Audio.
- **Más vida estilo *The Office***: mascota de oficina (`🐕 Perrito` / `🐈 Gatito`), delivery de salteñas (`10:30 BO`) y pizza nocturna (`>20:30 BO`), pizarras dinámicas por ala, reuniones express de coordinación Swarm, bostezo/estiramiento y chisme en el dispensador de agua.
- **Lectura en vivo de `transcript.jsonl` + Hooks resilientes en Windows**: vigila `~/.gemini/antigravity/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` (y opcionalmente `antigravity-ide`, `antigravity-cli` y `jetski`), con lectura tolerante a bloqueos transitorios NTFS (`EBUSY`/`EPERM`/`EACCES`) e histéresis de turno para no parpadear entre micro-pasos.
- **4 Skins Visuales de Oficina (`officeSkin`)**: cambia al instante entre **Scranton Clásico**, **Cyber NOC Dark**, **Madera Cálida** y **Retro Game Boy** desde el selector de la cabecera (con persistencia de skin, tema claro/oscuro y zoom `1x`/`1.5x`).
- **Menú contextual con clic derecho**: haz **clic derecho** sobre cualquier personaje del mapa 2D o tarjeta del panel inferior para abrir un menú flotante con 4 acciones rápidas:
  - `📋 Abrir expediente`
  - `📝 Copiar último resumen`
  - `💬 Adjuntar al chat actual`
  - `⚡ Asignar tarea rápida`
- **Línea de Tiempo del Turno & Badges**: el expediente lateral incluye **`⏱ Línea de Tiempo del Turno`** con barra proporcional y duración de cada fase (`pensando`, `herramienta`, `subagentes`, `respuesta final`, `error`, `cancelado`), además de badges para `👀 Esperando tu confirmación` y `🔥 Swarm Activo`.
- **3 Alertas Sonoras Retro 8-bit (Web Audio API)**: apagadas por defecto (`🔇 Silencio`), activables con `🔊 Sonido` en la cabecera para reproducir únicamente 3 efectos sintetizados 100% sin archivos externos: **explosión**, **alerta/error** y **tarea completada / Swarm finalizado**.
- **Clima en Vivo & Ciclo Día/Tarde/Noche Bolivia (`UTC-4`)**: consulta no bloqueante a Open-Meteo (Auto IP, fijo `Santa Cruz, BO` o ciudad personalizada en `⚙ Carpetas`, con fallback offline inmediato a `Santa Cruz, BO`). Anima cielo, nubes, lluvia, relámpagos o neblina en la ventana y ajusta la iluminación ambiental (mañana, atardecer dorado y noche con brillo de monitores).
- **Decoradores Progresivos por Épocas (BO & Estilo Camba 24 de Sep)**:
  - Durante los días previos al evento (`decorating`), **2 ayudantes decoradores** entran con cajas por la puerta principal colocando guirnaldas antes de la decoración completa (`decorated`). También puedes probarlos en cualquier momento con `🎬 Previsualizar Decoradores` en `⚙ Carpetas`.
  - Calendario boliviano completo: **24 de Septiembre · Efemérides de Santa Cruz (Estilo Camba)** con banderines verde-blanco-verde, **Sombrero de Saó** y flores de **Tajibo/Toborochi**, **6 de Agosto · Fiestas Patrias Bolivia**, **Carnaval Cruceño**, **Día del Trabajo**, **Año Nuevo Andino Amazónico Chaqueño**, **Halloween**, **Navidad** y **Año Nuevo**, más **Casual Friday** cada viernes.
- **Horario de Almuerzo Bolivia (`12:30–14:00 BO`)**: hasta 3 agentes en espera salen a almorzar por la puerta principal (`🍽️ Almorzando (14:00)`), manteniendo personal activo dentro de la oficina; si reciben una tarea, alerta o interacción, regresan corriendo a su escritorio (`🏃`).
- **Trofeos Dundie, Racha `SIN EXPLOSIONES` y Rescate con Extintor**:
  - Cartel de seguridad en pared contando días calendario en hora Bolivia sin cancelaciones explosivas (reinicia a `00` con `USER_CANCELED` o `💥 Cancelar`) + modal **`🏆 Trofeos Dundie & Racha`** (accesible desde la cabecera, la repisa de Gerencia o el cartel) con **6 trofeos** desbloqueables.
  - **Rescate con extintor**: tras una explosión (~4.5s), un compañero disponible o técnico auxiliar acude con un extintor rojo, rocía espuma blanca sobre el monitor humeante y restaura la estación.
- **Animaciones expresivas, Props interactivos y Cola de Café**:
  - Mirada a cámara estilo *Jim Halpert* (`👀 ¿Aprobamos?`) cuando `ask_question`, `exit_plan_mode` o la respuesta final termina con `?`; engranajes giratorios tras >15s pensando y destello de bombilla `💡` al actuar; aura *On Fire* y celebración con confeti **exclusivamente** en chats `/swarm` o con herramientas swarm.
  - Cola ordenada de 4 lugares en la cafetera, asientos sin apilamiento para clones/subagentes, anexo dinámico limpio para automatizaciones y props interactivos en el mapa (TV DVD, fotocopiadora Xerox, dispensador de agua, plantas que florecen, repisa Dundie, cartel de explosiones y broma ocasional de engrapadora en gelatina).
- **Modo Mini-Widget y Vista Expandida**: barra compacta con retratos pixel-art cuando estás programando y oficina completa en 1 clic.

## Instalación directa en Antigravity (Windows / macOS / Linux)

```powershell
git clone https://github.com/Brunees-hash/Officeagents.git
cd Officeagents

# Validar e instalar como Plugin + MCP App nativo (sin encender servidores manuales)
agy plugin validate --strict .
agy plugin install .
```

También puedes instalarlo directo desde GitHub si tu versión de `agy` tiene acceso al repositorio:

```powershell
agy plugin install https://github.com/Brunees-hash/Officeagents.git
```

### Cómo abrirlo en Antigravity

1. El servidor MCP (`ai-office_office`) y los 6 subagentes se cargan solos al abrir Antigravity.
2. En el panel lateral abre **`+` → `Plugins` → `AI Office`** (o escribe `/ai-office` en el chat).
3. Si deseas correrlo también en navegador local independiente: `npm start` (`http://localhost:4173`).

## Desarrollo

```bash
npm install
npm run typecheck
npm run build
npm test
```
