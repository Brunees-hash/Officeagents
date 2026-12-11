import type { ConversationDetail, OfficeAgent } from "../server/types.js";
import { ZONE_METADATA } from "../server/zone-classifier.js";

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

export function renderInspectorDrawer(options: {
  detail: ConversationDetail | null;
  loading: boolean;
  canAttachContext: boolean;
}): string {
  const { detail, loading, canAttachContext } = options;

  if (loading && !detail) {
    return `
      <div class="inspector-backdrop" data-action="close-inspector">
        <aside class="inspector-drawer" role="dialog" aria-label="Inspector de agente">
          <div class="inspector-header">
            <div>
              <div class="brand-title">Cargando expediente…</div>
              <div class="brand-sub">Leyendo transcript.jsonl</div>
            </div>
            <button class="btn" data-action="close-inspector">Cerrar</button>
          </div>
        </aside>
      </div>
    `;
  }

  if (!detail) return "";

  const { agent, steps, definedSubagents, invokedSubagents, transcriptPath } = detail;
  const zone = ZONE_METADATA[agent.zone];

  return `
    <div class="inspector-backdrop" data-action="close-inspector">
      <aside class="inspector-drawer" role="dialog" aria-label="Resumen de conversación de ${escapeHtml(agent.name)}" data-stop-propagation="true">
        <div class="inspector-header">
          <div>
            <div class="brand-title">${escapeHtml(agent.name)}</div>
            <div class="brand-sub">${escapeHtml(agent.automationMeta ? "Automatización Programada" : agent.role)} · ${escapeHtml(zone.name)}</div>
          </div>
          <button class="btn" data-action="close-inspector" aria-label="Cerrar inspector">✕</button>
        </div>

        <div class="stat-strip">
          <span class="stat-chip ${agent.automationMeta?.paused ? "paused" : agent.automationMeta && agent.status === "idle" ? "scheduled" : agent.status}">
            <span class="pulse-dot ${agent.status === "working" && !agent.automationMeta?.paused ? "live" : ""}"></span>
            ${statusLabel(agent)}
          </span>
          <span class="stat-chip" style="background: var(--ao-surface-alt); color: var(--ao-muted);">
            ${escapeHtml(agent.sourceApp)}
          </span>
          <span class="stat-chip" style="background: var(--ao-surface-alt); color: var(--ao-muted);">
            ${agent.stepsCount} pasos
          </span>
        </div>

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
                   <div style="display:flex; justify-content:space-between; gap:8px; margin-bottom:4px;">
                     <strong>${escapeHtml(agent.automationMeta.scheduleLabel)}</strong>
                     <span style="font-family:var(--ao-mono); font-size:11px; color:${agent.automationMeta.paused ? "var(--ao-idle)" : "var(--ao-working)"};">
                       ${agent.automationMeta.paused ? "⏸ Pausada" : "⏱ Activa"}
                     </span>
                   </div>
                   <div class="brand-sub">
                     Estación temática: <code>${escapeHtml(agent.automationMeta.propType)}</code> · Cron: <code>${escapeHtml(agent.automationMeta.cron)}</code>
                   </div>
                 </div>
               </div>`
            : ""
        }

        <div class="inspector-section">
          <div class="section-label">Conversación & Resumen</div>
          <div class="info-box">
            <div style="font-weight:700; margin-bottom:4px;">${escapeHtml(agent.conversationTitle)}</div>
            <div style="color: var(--ao-muted);">${escapeHtml(agent.summary)}</div>
            ${
              agent.activeTool
                ? `<div style="margin-top:6px; font-family:var(--ao-mono); font-size:11px;">
                     Herramienta actual: <strong>${escapeHtml(agent.activeTool)}</strong>
                   </div>`
                : ""
            }
          </div>
        </div>

        ${
          canAttachContext
            ? `<div class="controls-row">
                 <button class="btn primary" data-action="attach-context" data-agent-id="${escapeHtml(agent.id)}">
                   Adjuntar estado al chat actual
                 </button>
               </div>`
            : ""
        }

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
                           <span>${escapeHtml(sub.typeName)} · ${escapeHtml(ZONE_METADATA[sub.zone].name)}</span>
                         </div>
                         <div style="color: var(--ao-muted);">${escapeHtml(sub.promptSnippet || "Subagente delegado")}</div>
                       </div>`,
                     )
                     .join("")}
                   ${
                     definedSubagents.length > 0
                       ? `<div class="brand-sub">Definidos con define_subagent: <code>${escapeHtml(definedSubagents.join(", "))}</code></div>`
                       : ""
                   }
                 </div>
               </div>`
            : ""
        }

        <div class="inspector-section">
          <div class="section-label">Últimos pasos en transcript.jsonl</div>
          <div class="step-list">
            ${
              steps.length === 0
                ? `<div class="info-box" style="color:var(--ao-muted);">Sin pasos registrados todavía en este escritorio.</div>`
                : steps
                    .slice(-8)
                    .reverse()
                    .map(
                      (step) => `
                      <div class="step-row ${step.isError ? "error" : ""}">
                        <div class="step-meta">
                          <span>#${step.stepIndex} · ${escapeHtml(step.type)}</span>
                          <span>${escapeHtml(step.status)} · ${formatTime(step.createdAt)}</span>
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
            ? `<div class="inspector-section">
                 <div class="section-label">Archivo vigilado</div>
                 <div class="path-badge">${escapeHtml(transcriptPath)}</div>
               </div>`
            : ""
        }
      </aside>
    </div>
  `;
}
