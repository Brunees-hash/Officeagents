---
name: ai-office
description: >-
  Open the Antigravity AI Office live 2D isometric side panel to monitor active
  conversations, tools, and subagents across Escritorio Principal, Ala Odoo ERP,
  Ala Redes / Cisco, and Rincón Creativo. Use when the user asks to open the
  office monitor, watch agents working live, or check active subagent status.
---

# Antigravity AI Office

When the user invokes `/ai-office` or asks to see their agents working live:

1. Call the `open_ai_office` MCP tool from the `ai-office_office` server.
   - Pass `mode: "demo"` only if the user explicitly asks for demo/simulator mode.
   - Pass `view: "mini"` if the user explicitly asks for the compact mini-widget; otherwise default to `"expanded"`.
2. Return a brief, clear summary of the active agents, zones, and any errors reported by the tool.
3. Remind the user they can toggle between **Mini-Widget** and **Oficina Expandida** directly inside the side panel without triggering another LLM turn.
