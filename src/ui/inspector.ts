import type { AgentCustomization, ConversationDetail, OfficeAgent, TurnPhaseItem } from "../server/types.js";
import { ZONE_METADATA } from "../server/zone-classifier.js";

const SHIRT_SWATCHES = [
  { hex: "#1e3a8a", label: "Azul ejecutivo" },
  { hex: "#0d9488", label: "Verde Odoo" },
  { hex: "#d97706", label: "Ámbar Cisco" },
  { hex: "#e11d48", label: "Coral Creativo" },
  { hex: "#7c3aed", label: "Violeta" },
  { hex: "#15803d", label: "Verde Cruceño" },
  { hex: "#334155", label: "Gris Pizarra" },
  { hex: "#f8fafc", label: "Blanco Clásico" },
] as const;

const HAIR_SWATCHES = [
  { hex: "#1f2937", label: "Negro" },
  { hex: "#5c3d22", label: "Castaño" },
  { hex: "#9a3412", label: "Cobrizo" },
  { hex: "#d97706", label: "Rubio" },
  { hex: "#94a3b8", label: "Canoso" },
  { hex: "#7e22ce", label: "Fantasía" },
] as const;

const HAIR_STYLES: Array<{ id: NonNullable<AgentCustomization["hairStyle"]>; label: string }> = [
  { id: "short", label: "Corto" },
  { id: "long", label: "Largo" },
  { id: "bun", label: "Moño" },
  { id: "center_part", label: "Raya" },
  { id: "tousled", label: "Despeinado" },
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatTime(isoStr: string): string {
  try {
    return new Date(isoStr).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "";
  }
}

function formatDurationMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "0ms";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 60_000) {
    const sec = ms / 1000;
    return sec < 10 ? `${sec.toFixed(1)}s` : `${Math.round(sec)}s`;
  }
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}

function normalizePhaseKind(kind: TurnPhaseItem["kind"]): TurnPhaseItem["kind"] {
  switch (kind) {
    case "thinking":
    case "tool":
    case "subagent":
    case "reply":
    case "error":
    case "canceled":
      return kind;
    default:
      return "tool";
  }
}

function renderTurnTimeline(phases: TurnPhaseItem[] | undefined, totalTurnDurationMs?: number): string {
  const items = phases ?? [];
  const sumDuration = items.reduce((acc, item) => acc + Math.max(0, item.durationMs), 0);
  const totalMs = Math.max(totalTurnDurationMs ?? 0, sumDuration);

  return `
    <div class="inspector-section">
      <div class="timeline-header">
        <div class="section-label">⏱ Progreso de la consulta actual</div>
        ${totalMs > 0 ? `<span class="timeline-total">Total ${formatDurationMs(totalMs)}</span>` : ""}
      </div>
      ${
        items.length === 0
          ? `<div class="info-box" style="color:var(--ao-muted);">Sin movimientos registrados aún en esta consulta.</div>`
          : `<div class="timeline-list">
              ${items
                .map((item) => {
                  const kind = normalizePhaseKind(item.kind);
                  const dur = Math.max(0, item.durationMs);
                  const pct =
                    totalMs > 0 && dur > 0
                      ? Math.min(100, Math.max(4, Math.round((dur / totalMs) * 100)))
                      : 0;
                  const durText =
                    dur > 0
                      ? formatDurationMs(dur)
                      : kind === "canceled"
                        ? "Cancelado"
                        : kind === "error"
                          ? "Con alerta"
                          : "< 1s";
                  return `
                  <div class="timeline-row">
                    <div class="timeline-row-top">
                      <span class="timeline-label-group">
                        <span class="timeline-dot kind-${kind}" aria-hidden="true"></span>
                        <span class="timeline-label">${escapeHtml(item.label)}</span>
                      </span>
                      <span class="timeline-duration">${durText}</span>
                    </div>
                    <div class="timeline-bar-track" aria-hidden="true">
                      <div class="timeline-bar-fill kind-${kind}" style="width:${pct}%;"></div>
                    </div>
                  </div>`;
                })
                .join("")}
            </div>`
      }
    </div>
  `;
}

function statusLabel(agent: OfficeAgent): string {
  if (agent.automationMeta) {
    if (agent.automationMeta.paused) return "⏸ Pausada";
    if (agent.status === "working") return "⚡ Ejecutando ahora";
    if (agent.status === "canceled") return "Cancelada (💥)";
    if (agent.status === "error") return "Alerta / Error";
    return "⏱ Programada (Esperando horario)";
  }
  if (agent.status === "working") return "Trabajando en vivo";
  if (agent.status === "canceled") return "Cancelada (💥)";
  if (agent.status === "error") return "Alerta / Error";
  return "En espera / Café";
}

function describePlainNow(agent: OfficeAgent): string {
  if (agent.status === "canceled") {
    return "Cancelaste la última solicitud antes de terminar; su estación mostró el aviso de cancelación y volvió a esperar nuevas órdenes.";
  }
  if (agent.status === "error") {
    return agent.errorMessage
      ? `Se detuvo porque encontró este problema: ${agent.errorMessage}`
      : "Se detuvo por un problema que necesita tu revisión.";
  }
  if (agent.awaitingConfirmation) {
    return "Ya preparó una propuesta o pregunta y está esperando tu confirmación en el chat para seguir.";
  }
  if (agent.status === "working") {
    return agent.currentAction || "Está atendiendo tu consulta paso a paso.";
  }
  if (agent.automationMeta) {
    return agent.automationMeta.paused
      ? "Esta tarea automática está en pausa por ahora."
      : `Está lista y esperando su próximo horario (${agent.automationMeta.scheduleLabel}).`;
  }
  return "Ya terminó su última tarea y está en pausa tomando café hasta que le des una nueva orden.";
}

function friendlyStepType(type: string): string {
  switch (type.toUpperCase()) {
    case "USER_INPUT":
      return "👤 Tu mensaje";
    case "PLANNER_RESPONSE":
      return "🤖 Respuesta del agente";
    case "SYSTEM_MESSAGE":
      return "🤝 Aviso del equipo";
    case "ERROR_MESSAGE":
      return "⚠️ Alerta";
    case "GENERIC":
    default:
      return "⚙️ Revisión realizada";
  }
}

function friendlyStepStatus(status: string): string {
  const s = status.toUpperCase();
  if (s === "RUNNING") return "En curso";
  if (s === "ERROR" || s === "FAILED") return "Con alerta";
  if (s === "CANCELLED" || s === "CANCELED" || s === "ABORTED" || s === "INTERRUPTED") return "Cancelado";
  return "Listo";
}

export function renderInspectorDrawer(options: {
  detail: ConversationDetail | null;
  loading: boolean;
  canAttachContext: boolean;
  coffeeNeed?: number;
  customization?: AgentCustomization | null;
  avatarUrl?: string;
  openCustomizer?: boolean;
}): string {
  const {
    detail,
    loading,
    canAttachContext,
    coffeeNeed = 0,
    customization = null,
    avatarUrl,
    openCustomizer = false,
  } = options;

  if (loading && !detail) {
    return `
      <div class="inspector-backdrop" data-action="close-inspector">
        <aside class="inspector-drawer" role="dialog" aria-label="Inspector de agente">
          <div class="inspector-header">
            <div>
              <div class="brand-title">Cargando expediente…</div>
              <div class="brand-sub">Leyendo actividad del agente</div>
            </div>
            <button class="btn" data-action="close-inspector">Cerrar</button>
          </div>
        </aside>
      </div>
    `;
  }

  if (!detail) return "";

  const {
    agent,
    steps,
    definedSubagents,
    invokedSubagents,
    transcriptPath,
    turnTimeline,
    totalTurnDurationMs,
    contextHealth,
    skills,
  } = detail;
  const zone = ZONE_METADATA[agent.zone];
  const resolvedSkills = skills ?? agent.skills ?? [];
  const displayName = customization?.nickname?.trim() || agent.name;
  const hasCustom = Boolean(
    customization &&
      (customization.nickname || customization.shirt || customization.hair || customization.hairStyle),
  );

  return `
    <div class="inspector-backdrop" data-action="close-inspector">
      <aside class="inspector-drawer" role="dialog" aria-label="Resumen de conversación de ${escapeHtml(displayName)}" data-stop-propagation="true">
        <div class="inspector-header">
          <div style="display:flex; align-items:center; gap:9px; min-width:0;">
            ${avatarUrl ? `<img src="${avatarUrl}" alt="${escapeHtml(displayName)}" class="pixel-portrait" style="width:36px; height:40px;" />` : ""}
            <div style="min-width:0;">
              <div class="brand-title">${escapeHtml(displayName)}</div>
              <div class="brand-sub">${escapeHtml(agent.automationMeta ? "Automatización Programada" : agent.role)} · ${escapeHtml(zone.name)}</div>
              ${
                agent.workspaceLabel
                  ? `<div style="margin-top:4px;"><span class="workspace-pill">📁 ${escapeHtml(agent.workspaceLabel)}</span></div>`
                  : ""
              }
            </div>
          </div>
          <button class="btn" data-action="close-inspector" aria-label="Cerrar inspector">✕</button>
        </div>

        <div class="stat-strip">
          <span class="stat-chip ${agent.automationMeta?.paused ? "paused" : agent.automationMeta && agent.status === "idle" ? "scheduled" : agent.status}">
            <span class="pulse-dot ${agent.status === "working" && !agent.automationMeta?.paused ? "live" : ""}"></span>
            ${statusLabel(agent)}
          </span>
          <span class="stat-chip" style="background: var(--ao-surface-alt); color: var(--ao-muted);">
            ${agent.stepsCount} acciones
          </span>
          ${
            agent.isStalled && agent.status === "working"
              ? `<span class="stat-chip stalled-badge">⏳ Demorado (${agent.stalledSeconds ?? 135}s)</span>`
              : ""
          }
          ${
            !agent.automationMeta && coffeeNeed > 0
              ? `<span class="stat-chip" style="background: var(--ao-surface-alt); color: var(--ao-text);">☕ Carga café: ${Math.min(4, coffeeNeed)}/4</span>`
              : ""
          }
          ${
            agent.awaitingConfirmation
              ? `<span class="stat-chip confirm-badge">👀 Esperando tu confirmación</span>`
              : ""
          }
          ${
            agent.isSwarm
              ? `<span class="stat-chip swarm-badge">🔥 Swarm Activo</span>`
              : ""
          }
        </div>

        <div class="inspector-section">
          <div class="section-label">🎯 Qué está haciendo ahora</div>
          <div class="info-box">
            <div style="font-weight:700; margin-bottom:4px;">${escapeHtml(describePlainNow(agent))}</div>
            ${
              agent.conversationTitle
                ? `<div style="color: var(--ao-muted); font-size:12px;">Pedido actual: ${escapeHtml(agent.conversationTitle)}</div>`
                : ""
            }
          </div>
        </div>

        ${
          !agent.automationMeta
            ? `<div class="inspector-section">
                 <details class="customizer-details" ${openCustomizer ? "open" : ""}>
                   <summary class="customizer-summary">🎨 Personalizar apariencia y apodo ${hasCustom ? "· ✓ Editado" : ""}</summary>
                   <div class="customizer-body" data-custom-desk-id="${escapeHtml(agent.deskId)}">
                     <div class="customizer-row">
                       <label class="customizer-label" for="custom-agent-nickname">Apodo:</label>
                       <input type="text" id="custom-agent-nickname" class="text-input" maxlength="24"
                         placeholder="${escapeHtml(agent.name)}"
                         value="${escapeHtml(customization?.nickname ?? "")}" />
                       <button class="btn primary" data-action="custom-agent-nickname" data-desk-id="${escapeHtml(agent.deskId)}">OK</button>
                     </div>
                     <div class="customizer-group">
                       <span class="customizer-label">Camisa:</span>
                       <div class="swatch-row">
                         ${SHIRT_SWATCHES.map(
                           (s) => `
                           <button class="swatch-btn ${customization?.shirt === s.hex ? "active" : ""}"
                             style="background:${s.hex};"
                             title="${escapeHtml(s.label)}"
                             data-action="custom-agent-shirt"
                             data-desk-id="${escapeHtml(agent.deskId)}"
                             data-color="${s.hex}"
                             aria-label="Camisa ${escapeHtml(s.label)}"></button>`,
                         ).join("")}
                       </div>
                     </div>
                     <div class="customizer-group">
                       <span class="customizer-label">Cabello:</span>
                       <div class="swatch-row">
                         ${HAIR_SWATCHES.map(
                           (s) => `
                           <button class="swatch-btn ${customization?.hair === s.hex ? "active" : ""}"
                             style="background:${s.hex};"
                             title="${escapeHtml(s.label)}"
                             data-action="custom-agent-hair"
                             data-desk-id="${escapeHtml(agent.deskId)}"
                             data-color="${s.hex}"
                             aria-label="Cabello ${escapeHtml(s.label)}"></button>`,
                         ).join("")}
                       </div>
                     </div>
                     <div class="customizer-group">
                       <span class="customizer-label">Peinado:</span>
                       <div class="swatch-row">
                         ${HAIR_STYLES.map(
                           (st) => `
                           <button class="btn style-chip ${customization?.hairStyle === st.id ? "primary" : ""}"
                             data-action="custom-agent-hairstyle"
                             data-desk-id="${escapeHtml(agent.deskId)}"
                             data-style="${st.id}">${st.label}</button>`,
                         ).join("")}
                       </div>
                     </div>
                     ${
                       hasCustom
                         ? `<div style="display:flex; justify-content:flex-end;">
                              <button class="btn" data-action="custom-agent-reset" data-desk-id="${escapeHtml(agent.deskId)}">↺ Restablecer original</button>
                            </div>`
                         : ""
                     }
                   </div>
                 </details>
               </div>`
            : ""
        }

        ${
          agent.errorMessage
            ? `<div class="inspector-section">
                 <div class="section-label">Alerta Detectada</div>
                 <div class="error-box">${escapeHtml(agent.errorMessage)}</div>
               </div>`
            : ""
        }

        ${
          agent.automationMeta
            ? `<div class="inspector-section">
                 <div class="section-label">Automatización Programada</div>
                 <div class="info-box">
                   <div style="display:flex; justify-content:space-between; gap:8px; margin-bottom:4px; align-items:center;">
                     <strong>${escapeHtml(agent.automationMeta.scheduleLabel)}</strong>
                     <span style="font-family:var(--ao-mono); font-size:11px; color:${agent.automationMeta.paused ? "var(--ao-idle)" : "var(--ao-working)"};">
                       ${agent.automationMeta.paused ? "⏸ Pausada" : "⏱ Activa"}
                     </span>
                   </div>
                   <div class="brand-sub">
                     Estación: ${escapeHtml(agent.automationMeta.propType)} · Cron: <code>${escapeHtml(agent.automationMeta.cron)}</code>
                   </div>
                   <div class="auto-card-footer" style="margin-top:8px;">
                     <span class="brand-sub">⏳ Próxima corrida: <strong>${escapeHtml(agent.automationMeta.nextRunInLabel ?? (agent.automationMeta.paused ? "En pausa" : "Programada"))}</strong></span>
                     <button class="btn" data-action="toggle-automation" data-auto-id="${escapeHtml(agent.automationMeta.id)}" data-paused="${agent.automationMeta.paused ? "true" : "false"}">
                       ${agent.automationMeta.paused ? "▶ Reactivar" : "⏸ Pausar"}
                     </button>
                   </div>
                 </div>
               </div>`
            : ""
        }

        <div class="inspector-section">
          <div class="section-label">Resumen de la conversación</div>
          <div class="info-box">
            <div style="font-weight:700; margin-bottom:4px;">${escapeHtml(agent.conversationTitle)}</div>
            <div style="color: var(--ao-muted);">${escapeHtml(agent.summary)}</div>
            ${
              agent.status === "working"
                ? `<div style="margin-top:6px; font-size:12px;">
                     <strong>Tarea en curso:</strong> ${escapeHtml(agent.currentAction)}
                   </div>`
                : ""
            }
          </div>
        </div>

        ${
          contextHealth
            ? `<div class="inspector-section">
                 <div class="section-label">🚦 Salud de la conversación y velocidad</div>
                 <div class="context-health-card">
                   <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                     <span class="context-pill ${contextHealth.level}">${escapeHtml(contextHealth.label)}</span>
                     <span class="timeline-total">${contextHealth.stepsCount} pasos · ${contextHealth.fileSizeKb} KB · ${formatDurationMs(contextHealth.avgStepMs)}/paso</span>
                   </div>
                   <div class="brand-sub">${escapeHtml(contextHealth.recommendation)}</div>
                 </div>
               </div>`
            : ""
        }

        ${
          resolvedSkills.length > 0
            ? `<div class="inspector-section">
                 <div class="section-label">🧰 Habilidades integradas (${resolvedSkills.length})</div>
                 <div class="skill-chip-list">
                   ${resolvedSkills
                     .map((s) => `<span class="skill-chip">${escapeHtml(s.icon)} ${escapeHtml(s.label)}</span>`)
                     .join("")}
                 </div>
               </div>`
            : ""
        }

        ${
          canAttachContext
            ? `<div class="controls-row">
                 <button class="btn primary" data-action="attach-context" data-agent-id="${escapeHtml(agent.id)}">
                   Adjuntar estado al chat actual
                 </button>
               </div>`
            : ""
        }

        ${renderTurnTimeline(turnTimeline, totalTurnDurationMs)}

        ${
          invokedSubagents.length > 0 || definedSubagents.length > 0
            ? `<div class="inspector-section">
                 <div class="section-label">Subagentes (${invokedSubagents.length} invocados)</div>
                 <div class="step-list">
                   ${invokedSubagents
                     .map(
                       (sub) => `
                       <div class="step-row">
                         <div class="step-meta">
                           <strong>${escapeHtml(sub.role)}</strong>
                           <span>${escapeHtml(ZONE_METADATA[sub.zone].name)}</span>
                         </div>
                         <div style="color: var(--ao-muted);">${escapeHtml(sub.promptSnippet || "Apoyando en esta tarea")}</div>
                       </div>`,
                     )
                     .join("")}
                   ${
                     definedSubagents.length > 0
                       ? `<div class="brand-sub">Equipo disponible en la oficina: ${escapeHtml(definedSubagents.join(", "))}</div>`
                       : ""
                   }
                 </div>
               </div>`
            : ""
        }

        <div class="inspector-section">
          <div class="section-label">📝 Actividad reciente (paso a paso)</div>
          <div class="step-list">
            ${
              steps.length === 0
                ? `<div class="info-box" style="color:var(--ao-muted);">Sin movimientos registrados todavía en este escritorio.</div>`
                : steps
                    .slice(-8)
                    .reverse()
                    .map(
                      (step) => `
                      <div class="step-row ${step.isError ? "error" : ""}">
                        <div class="step-meta">
                          <span>#${step.stepIndex} · ${escapeHtml(friendlyStepType(step.type))}</span>
                          <span>${escapeHtml(friendlyStepStatus(step.status))} · ${formatTime(step.createdAt)}</span>
                        </div>
                        <div>${escapeHtml(step.summary)}</div>
                      </div>`,
                    )
                    .join("")
            }
          </div>
        </div>

        ${
          transcriptPath
            ? `<details style="margin-top:4px;">
                 <summary class="section-label" style="cursor:pointer;">Detalles técnicos (ruta de registro)</summary>
                 <div class="path-badge" style="margin-top:6px;">${escapeHtml(transcriptPath)}</div>
               </details>`
            : ""
        }
      </aside>
    </div>
  `;
}
