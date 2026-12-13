export const $ = (s) => document.querySelector(s);
export const app = $("#app");

export const state = {
  me: null,
  V: { from: "", to: "", mode: "month", cur: new Date(), q: "", status: "" },
  E: { q: "", status: "", from: "", to: "", page: 1 },
  C: { q: "", sort: "recent", status: "" },
  F: { q: "", status: "", from: "", to: "" },
  TM: { q: "", role: "" },
  R: { eventId: "", q: "", data: null, events: [], settings: null },
};

export const e = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

export const ST = {
  rascunho: "Rascunho",
  pendente: "Proposta",
  preparacao: "Em preparação",
  confirmado: "Confirmado",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

export const FIN_ST = {
  pendente: "A receber",
  pago: "Recebido",
  atrasado: "Atrasado",
  cancelado: "Cancelado",
};

export const TIPOS = ["Casamento", "Corporativo", "Show", "Aniversário", "Formatura", "Outro"];

export const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const pd = (s) => new Date(s + "T00:00");

export const add = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const fmt = (s) =>
  s ? pd(s).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export const longDate = (s) =>
  s ? pd(s).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }) : "";

export function formatConfiguredDate(s, format = "dd/mm/aaaa") {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "")) return "";
  const [year, month, day] = s.split("-");
  if (format === "aaaa-mm-dd") return `${year}-${month}-${day}`;
  if (format === "mm/dd/aaaa") return `${month}/${day}/${year}`;
  return `${day}/${month}/${year}`;
}

export const mes = (d) => d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

export const money = (v) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const toast = (m, err) => {
  const t = document.createElement("div");
  t.className = "toast" + (err ? " err" : "");
  t.setAttribute("role", "status");
  t.setAttribute("aria-live", "polite");
  t.setAttribute("aria-atomic", "true");
  t.textContent = document.body.classList.contains("a11y-visual-alerts") ? `Aviso: ${m}` : m;
  document.body.append(t);
  setTimeout(() => t.remove(), 3500);
};

export const api = async (m, u, b) => {
  const r = await fetch("/api" + u, {
    method: m,
    headers: { "Content-Type": "application/json" },
    body: b ? JSON.stringify(b) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw j;
  return j;
};

export const errMsg = (x) =>
  x.fields ? Object.values(x.fields).join(" ") : x.error || "Erro inesperado.";

export const field = (l, n, v = "", t = "text", x = "") =>
  `<label>${l}<input name="${n}" type="${t}" value="${e(v)}" ${x}></label>`;

export const sel = (l, n, o, v, x = "") =>
  `<label>${l}<select name="${n}" ${x}>${o.map(([k, t]) => `<option value="${e(k)}" ${String(k) === String(v ?? "") ? "selected" : ""}>${e(t)}</option>`).join("")}</select></label>`;

export const badge = (s) => `<span class="badge s-${s}">${ST[s] || FIN_ST[s] || s}</span>`;

export const statusOpts = [["", "Todos os status"], ...Object.entries(ST)];
export const financeStatusOpts = [["", "Todos os status"], ...Object.entries(FIN_ST)];

export const metricCard = (label, value, tone = "") =>
  `<article class="card stat ${tone}"><small>${e(label)}</small><h2>${e(value)}</h2></article>`;

export const ini2 = (n) => {
  const w = String(n).split(/\s+/).filter((x) => /^[\p{L}\p{N}]/u.test(x));
  return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || "?").slice(0, 2)).toUpperCase();
};

export const ini = (n) =>
  String(n).split(/\s+/).filter((w) => /^[\p{L}\p{N}]/u.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

// Sequência exata do menu solicitada
export const NAV = [
  ["overview", "Visão Geral"],
  ["agenda", "Agenda"],
  ["clients", "Clientes"],
  ["events", "Eventos"],
  ["team", "Equipe"],
  ["repertoire", "Repertório"],
  ["finances", "Financeiro"],
  ["reports", "Relatórios"],
  ["settings", "Configurações"],
  ["accessibility", "Acessibilidade"],
  ["admin", "Colaboradores"],
];

const SUBS = {
  overview: "Resumo dos seus eventos e indicadores",
  agenda: "Planeje eventos, ensaios e compromissos da equipe.",
  clients: "Gerencie seu portfólio de clientes e casais.",
  events: "Acompanhe contratos, propostas e a operação de cada evento.",
  team: "Gerencie os integrantes e suas funções",
  repertoire: "Organize músicas, momentos e aprovação por evento.",
  finances: "Acompanhe recebimentos, parcelas e vencimentos.",
  reports: "Consulte indicadores e exporte relatórios.",
  settings: "Gerencie o perfil da empresa e as preferências da conta.",
  accessibility: "Ajuste leitura, contraste, movimento e formas de interação.",
  admin: "Gerencie colaboradores, permissões e auditoria da organização.",
  account: "Gerencie seus dados de acesso",
};

const subOf = (page, title) =>
  /^(Cadastrar|Editar)/.test(title)
    ? "Preencha os dados principais para iniciar o planejamento."
    : /^Detalhes/.test(title)
      ? "Consulte as informações completas do evento."
      : SUBS[page] || "";

const ICONS = {
  overview: "visao_geral",
  agenda: "agenda",
  clients: "cliente",
  events: "evento",
  team: "equipe",
  repertoire: "repertorio",
  finances: "financeiro",
  reports: "relatorio",
  admin: "equipe",
};

const navIcon = (k) =>
  k === "accessibility"
    ? `<svg class="mi" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="4.5" r="1.8"/><path d="m5 8 7 1.5L19 8M12 10v4.5M9 21l3-6.5 3 6.5"/></svg>`
    : ICONS[k]
      ? `<img class="mi" src="icons/${ICONS[k]}.png" alt="" width="20" height="20">`
      : "";

export const shell = (page, title, body, actions = "") => {
  const me = state.me;
  const visibleNav = NAV.filter(([key]) => key !== "admin" || me.role === "admin");
  const who = me.name || me.email;
  const tab = ([k, l]) => `<a href="#/${k}" class="${k == page ? "on" : ""}">${k == "overview" ? "Início" : l}</a>`;
  app.innerHTML = `<aside class="side"><a class="logo" href="#/overview"><img class="brand-logo" src="logo.jpg" width="150" height="120" alt="Logo MWE Harmonize"><span class="leg_mwe">MWE Harmonize</span><small>Gestão de Eventos Musicais</small></a><nav aria-label="Menu principal">${visibleNav.map(([k, l]) => `<a href="#/${k}" class="${k == page ? "on" : ""}"${k == page ? ' aria-current="page"' : ""}><span class="ni">${navIcon(k)}<b>${l}</b></span></a>`).join("")}</nav><a class="btn rose newbtn" href="#/event/new">Novo evento</a><div class="me side-user"><a class="avatar" href="#/account" aria-label="Minha conta">${e(ini2(who))}</a><a class="who" href="#/account"><b>${e(who)}</b><small>${e(me.email || "")}</small></a><button type="button" data-act="logout" class="exit" title="Sair" aria-label="Sair">↪</button></div></aside><div class="workspace"><header class="top"><div class="leg_cabecalho"><h1>${title}</h1><p>${e(subOf(page, title))}</p></div><div class="head-actions">${actions}</div><div class="top-user"><span class="avatar">${e(ini2(who))}</span><span><b>${e(who)}</b><small>MWE Harmonize</small></span></div></header><main>${body}</main></div><nav class="tabbar" aria-label="Navegação principal">${visibleNav.map(tab).join("")}<a href="#/account">Conta</a></nav>`;
};

export const evRow = (x) =>
  `<div class="card item" data-act="open" data-id="${x.id}"><div><h3>${e(x.name)}</h3><small>${e(x.client_name || "Sem cliente")} · ${fmt(x.date)} ${e(x.start_time || "")} · ${e(x.venue || "Local a definir")}${x.city ? ", " + e(x.city) : ""}${x.lineup ? " · " + e(x.lineup) : ""}</small></div>${badge(x.status)}</div>`;
