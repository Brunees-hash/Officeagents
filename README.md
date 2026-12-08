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
| `generador-imagenes` | **Rincón Creativo** | Diseño visual, generación de imágenes, mockups UI y banners |

## Vida en vivo en la oficina (60 FPS + Pathfinding)

- **Lectura en vivo de `transcript.jsonl`**: vigila `C:\Users\<USUARIO>\.gemini\antigravity\brain\<conversation-id>\.system_generated\logs\transcript.jsonl` (y opcionalmente `antigravity-ide` y `antigravity-cli`).
- **Caminatas y rutinas reales**:
  - **Ida por café (`idle`)**: los agentes se levantan de su silla, caminan por los pasillos hasta la cafetera de la cocina, sirven café, llevan la taza blanca humeante en la mano al dispensador de agua o mesas y charlan entre ellos.
  - **Ejecución de tareas (`working`)**: al recibir una tarea real o simulada, reaccionan (`❗`), pasan por la oficina de gerencia o caminan desde la cafetería con carpeta en mano hasta su escritorio, teclean en vivo y hacen recados físicos al **Rack Cisco**, la **Copiadora Xerox**, los **Archiveros de Contabilidad** o el **Caballete de Arte**.
  - **Sala de Juntas y Alertas**: juntas alrededor de la mesa de caoba (con el logo DVD rebotando en la TV) y chispas/reacción de alerta cuando un paso reporta error.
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
