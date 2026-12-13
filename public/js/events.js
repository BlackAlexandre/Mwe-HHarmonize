import { state, e, ST, TIPOS, fmt, money, api, errMsg, field, sel, badge, statusOpts, toast, shell } from "./core.js";

const MOM = [
  ["entrada", "Entrada"],
  ["assinaturas", "Assinaturas"],
  ["saida", "Saída"],
  ["coquetel", "Coquetel"],
  ["outro", "Outro"],
];

const KEYS = [
  "name", "type", "date", "start_time", "end_time", "client_id", "contact",
  "venue", "city", "lineup", "attire", "crew_arrival", "venue_contact", "contract_value",
];

const pct = (d) =>
  Math.round(
    ((KEYS.filter((k) => d[k] !== null && d[k] !== undefined && d[k] !== "").length +
      (d.repertoire?.some((r) => r.title?.trim()) ? 1 : 0)) /
      (KEYS.length + 1)) *
      100,
  );

let W = null;

export async function eventsView() {
  const E = state.E;
  const qs = new URLSearchParams(Object.entries(E).filter(([k, v]) => v && k != "page"));
  const [ev, o] = await Promise.all([api("GET", "/events?" + qs), api("GET", "/overview")]);
  const n = (s) => o.byStatus.find((x) => x.status == s)?.n || 0;
  const per = 8;
  const pages = Math.max(1, Math.ceil(ev.length / per));
  const pg = Math.min(E.page || 1, pages);
  const rows = ev.slice((pg - 1) * per, pg * per);
  const box = (l, v, s) => `<div class="card stat"><small>${l}</small><h2>${v}</h2><span class="note">${s}</span></div>`;
  shell(
    "events",
    "Eventos",
    `<div class="cards">${box("EVENTOS CONFIRMADOS", n("confirmado"), "no total")}${box("PROPOSTAS PENDENTES", n("pendente"), "aguardando retorno")}${box("EM PREPARAÇÃO", n("preparacao"), "em andamento")}</div><div class="bar" style="margin-top:16px"><input data-o="E" data-k="q" placeholder="Buscar por evento, cliente ou local..." value="${e(E.q)}">${sel("", "s", statusOpts, E.status, 'data-o="E" data-k="status" aria-label="Status"')}<input type="date" data-o="E" data-k="from" value="${e(E.from)}" aria-label="Data inicial"><input type="date" data-o="E" data-k="to" value="${e(E.to)}" aria-label="Data final">${E.q || E.status || E.from || E.to ? '<button class="btn ghost" data-act="cleare">Limpar filtros</button>' : ""}<a class="btn ghost" href="#/agenda">Calendário</a></div><div class="card"><div class="between"><h3>Lista de eventos</h3><span class="note">${ev.length} evento(s)</span></div><div class="scroll"><table class="tbl"><thead><tr><th>Evento / cliente</th><th>Data</th><th>Local</th><th>Formação</th><th>Status</th><th>Ações</th></tr></thead><tbody>${rows.map((x) => `<tr><td><b>${e(x.name)}</b><br><small>${e(x.client_name || "Sem cliente")}</small></td><td>${fmt(x.date)}<br><small>${e(x.start_time || "")}</small></td><td>${e(x.venue || "—")}<br><small>${e(x.city || "")}</small></td><td>${e(x.lineup || "—")}</td><td>${badge(x.status)}</td><td class="nw"><a class="link" href="#/event/${x.id}">Ver</a> · <a class="link" href="#/event/${x.id}/edit">Editar</a> · <button class="link" data-act="delevent" data-id="${x.id}">Excluir</button></td></tr>`).join("") || '<tr><td colspan="6"><div class="empty note"><div><b>Nenhum evento encontrado</b>Ajuste os filtros ou use "Novo evento" para começar.</div></div></td></tr>'}</tbody></table></div><div class="between"><span class="note">Exibindo ${rows.length ? (pg - 1) * per + 1 : 0}–${(pg - 1) * per + rows.length} de ${ev.length}</span><div class="acts">${Array.from({ length: pages }, (_, i) => `<button class="btn ${i + 1 == pg ? "" : "ghost"}" data-act="page" data-p="${i + 1}" aria-label="Página ${i + 1}">${i + 1}</button>`).join("")}</div></div></div>`,
    '<a class="btn" href="#/event/new">+ Novo evento</a>',
  );
}

export async function eventRoute(s, q) {
  if (s[1] == "new") {
    W = { id: null, step: 1, d: { date: q.get("date") || "", start_time: q.get("time") || "", status: "rascunho", repertoire: [] } };
    return wizard();
  }
  const x = await api("GET", "/events/" + s[1]).catch(() => null);
  if (!x) {
    toast("Evento não encontrado.", 1);
    return (location.hash = "#/events");
  }
  if (s[2] == "edit") {
    W = { id: x.id, step: 1, d: x };
    return wizard();
  }
  detail(x);
}

function detail(x) {
  const t = (l, v) => `<div><small class="lbl">${l}</small><p>${e(v || "—")}</p></div>`;
  const hr = x.start_time ? x.start_time + (x.end_time ? " - " + x.end_time : "") : "—";
  const reps = MOM.map(([k, l]) => [l, x.repertoire.filter((r) => r.moment == k)]).filter((g) => g[1].length);
  const place = [x.venue, x.city, x.uf].filter(Boolean).join(", ");
  shell(
    "events",
    "Detalhes do evento",
    `<a href="#/agenda" class="back">← Voltar para a agenda</a>
<div class="card hero"><div class="hero-top"><div><h2>${e(x.name)}</h2><p class="note">${e(x.type || "Tipo não informado")}</p></div>${badge(x.status)}</div><div class="three">${t("Data", fmt(x.date))}${t("Horário", hr)}${t("Local", [x.venue, x.city].filter(Boolean).join(", "))}</div></div>
<div class="cols"><div>
<div class="card"><h3>Operacional</h3><div class="two">${t("Formação", x.lineup)}${t("Traje", x.attire)}${t("Chegada da equipe", x.crew_arrival)}${t("Contato no local", x.venue_contact)}${t("Cliente", x.client_name)}${t("Contato principal", x.contact)}</div></div>
<div class="card"><h3>Repertório aprovado</h3>${reps.length ? reps.map(([l, rs]) => rs.map((r, i) => `<div class="rep"><b>${i ? "" : l}</b><div><p>${e(r.title)}</p><small>${e([r.performer, r.notes].filter(Boolean).join(" · "))}</small></div></div>`).join("")).join("") : '<p class="note">Nenhuma música cadastrada.</p>'}</div>
</div><div>
<div class="card"><h3>Observações críticas</h3><p>${e(x.critical_notes || "Nenhuma observação crítica.")}</p>${x.notes ? `<p class="note">${e(x.notes)}</p>` : ""}</div>
<div class="card"><h3>Localização</h3><p>${e(place || "Local não informado")}</p>${x.venue ? `<a class="btn ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}">Abrir no mapa</a>` : ""}</div>
<div class="card"><h3>Status</h3>${sel("", "st", Object.entries(ST).filter((k) => k[0] != "rascunho" || x.status == "rascunho"), x.status, `data-chg="status" data-id="${x.id}" aria-label="Status do evento"`)}${x.contract_value != null ? `<p class="note">Valor do contrato: ${money(x.contract_value)}</p>` : ""}</div>
</div></div>`,
    `<a class="btn" href="#/event/${x.id}/edit">Editar</a> <button class="btn danger" data-act="delevent" data-id="${x.id}">Excluir</button>`,
  );
}

async function wizard() {
  const d = W.d, n = W.step, cl = await api("GET", "/clients");
  d.repertoire ||= [];
  const sec = (t, b) => `<section class="card sec"><h3>${t}</h3>${b}</section>`;
  const names = ["Dados gerais", "Cliente e local", "Música e equipe", "Financeiro"];
  const cn = cl.find((c) => c.id == d.client_id)?.name;
  const body = [
    sec("Informações do evento", `${field("Nome do evento *", "name", d.name, "text", 'placeholder="Digite o nome do evento"')}<div class="row">${sel("Tipo de evento", "type", [["", "Selecione o tipo"], ...TIPOS.map((t) => [t, t])], d.type)}${field("Data *", "date", d.date, "date")}</div><div class="row">${field("Horário de início *", "start_time", d.start_time, "time")}${field("Horário final", "end_time", d.end_time, "time")}</div>`),
    sec("Cliente e contato", `${sel("Cliente *", "client_id", [["", "Selecionar cliente"], ...cl.map((c) => [c.id, c.name])], d.client_id)}<p class="note"><a href="#/clients">Cadastrar novo cliente</a> (salve o rascunho antes)</p>${field("Contato principal", "contact", d.contact, "text", 'placeholder="Telefone ou e-mail"')}`) +
      sec("Local e observações", `${field("Local *", "venue", d.venue, "text", 'placeholder="Nome do local"')}<div class="row">${field("Cidade", "city", d.city)}${field("UF", "uf", d.uf, "text", "maxlength=2")}</div><label>Observações<textarea name="notes" rows="3">${e(d.notes)}</textarea></label><label>Observações críticas<textarea name="critical_notes" rows="3" placeholder="Restrições de ruído, acesso, montagem...">${e(d.critical_notes)}</textarea></label>`),
    sec("Música e equipe", `${field("Formação musical", "lineup", d.lineup, "text", 'placeholder="Ex.: Quarteto de cordas e harpa"')}<div class="row">${field("Traje", "attire", d.attire)}${field("Chegada da equipe", "crew_arrival", d.crew_arrival, "text", 'placeholder="Ex.: 14:30 (passagem de som)"')}</div>${field("Contato responsável no local", "venue_contact", d.venue_contact)}`) +
      sec("Repertório por momento", `${d.repertoire.map((r, i) => `<div class="reprow"><select data-r="moment" aria-label="Momento">${MOM.map(([k, l]) => `<option value="${k}" ${r.moment == k ? "selected" : ""}>${l}</option>`).join("")}</select><input data-r="title" aria-label="Música" placeholder="Música" value="${e(r.title)}"><input data-r="performer" aria-label="Formação" placeholder="Formação" value="${e(r.performer)}"><input data-r="notes" aria-label="Observações" placeholder="Observações" value="${e(r.notes)}"><button type="button" class="btn ghost" data-act="delrep" data-i="${i}" aria-label="Remover música">✕</button></div>`).join("")}<button type="button" class="btn ghost" data-act="addrep">+ Adicionar música</button>`),
    sec("Financeiro", `${field("Valor do contrato (R$)", "contract_value", d.contract_value, "number", 'min=0 step="0.01"')}<p class="note">Parcelas e recebimentos pertencem ao módulo Financeiro; aqui é salvo apenas o valor do contrato.</p>`) +
      sec("Revisão", `<p><b>${e(d.name || "—")}</b> ${d.type ? "· " + e(d.type) : ""}</p><p>${fmt(d.date)} · ${e(d.start_time || "—")}${d.end_time ? " – " + e(d.end_time) : ""}</p><p>Cliente: ${e(cn || "—")} · Local: ${e(d.venue || "—")}</p><p>Formação: ${e(d.lineup || "—")} · ${d.repertoire.filter((r) => r.title?.trim()).length} música(s)</p>${W.id && d.status != "rascunho" ? sel("Status", "status", Object.entries(ST).filter((k) => k[0] != "rascunho"), d.status) : ""}`),
  ][n - 1];
  const p = pct(d);
  shell(
    "events",
    W.id ? "Editar evento" : "Cadastrar novo evento",
    `<div class="steps">${names.map((t, i) => `<span class="${i + 1 == n ? "on" : ""} ${i + 1 < n ? "done" : ""}"><i>${i + 1}</i>${t}</span>`).join("")}</div><div class="cols wz"><form data-form="wizard">${body}<div class="acts"><a class="btn ghost" href="#/events">Cancelar</a><span style="flex:1"></span>${n > 1 ? '<button type="button" class="btn ghost" data-act="prev">Voltar</button>' : ""}${!W.id || d.status == "rascunho" ? '<button type="button" class="btn rose" data-act="draft">Salvar rascunho</button>' : ""}<button class="btn">${n < 4 ? "Continuar" : "Salvar evento"}</button></div></form><aside><div class="card"><div class="between"><h3>Progresso do cadastro</h3><b>${p}%</b></div><div class="bar2"><i style="width:${p}%"></i></div><p class="note">Etapa ${n} de 4 • ${names[n - 1]}</p></div><div class="card"><h3>Etapas do cadastro</h3>${names.map((t, i) => `<p class="stp ${i + 1 == n ? "on" : ""}"><i>${i + 1}</i><span><b>${t}</b><br><small>${i + 1 < n ? "Concluída" : i + 1 == n ? "Em preenchimento" : "Pendente"}</small></span></p>`).join("")}</div><div class="card dark"><small>ANTES DE CONTINUAR</small><h3>Revise os dados principais</h3><p>As informações poderão ser revisadas antes da confirmação final do evento.</p></div></aside></div>`,
    badge(d.status || "rascunho"),
  );
}

const readForm = (f) => {
  Object.assign(W.d, Object.fromEntries(new FormData(f)));
  if (W.step == 3)
    W.d.repertoire = [...f.querySelectorAll(".reprow")].map((r) =>
      Object.fromEntries([...r.querySelectorAll("[data-r]")].map((i) => [i.dataset.r, i.value])),
    );
};

async function saveEvent(status) {
  const d = W.d, btns = document.querySelectorAll("form[data-form=wizard] button");
  btns.forEach((b) => (b.disabled = true));
  const body = {
    ...d,
    status,
    repertoire: (d.repertoire || []).filter((r) => r.title?.trim()),
    contract_value: d.contract_value === "" || d.contract_value == null ? null : Number(String(d.contract_value).replace(",", ".")),
  };
  try {
    const x = W.id ? await api("PUT", "/events/" + W.id, body) : await api("POST", "/events", body);
    toast(status == "rascunho" ? "Rascunho salvo." : "Evento salvo.");
    location.hash = "#/event/" + x.id;
  } catch (x) {
    toast(errMsg(x), 1);
    btns.forEach((b) => (b.disabled = false));
  }
}

export const eventActions = {
  open: (t) => (location.hash = "#/event/" + t.dataset.id),
  cleare: (_, __, route) => {
    Object.assign(state.E, { q: "", status: "", from: "", to: "", page: 1 });
    route();
  },
  page: (t, _, route) => {
    state.E.page = +t.dataset.p;
    route();
  },
  addrep: (t) => {
    readForm(t.closest("form"));
    W.d.repertoire.push({ moment: "entrada", title: "" });
    wizard();
  },
  delrep: (t) => {
    readForm(t.closest("form"));
    W.d.repertoire.splice(+t.dataset.i, 1);
    wizard();
  },
  prev: (t) => {
    readForm(t.closest("form"));
    W.step--;
    wizard();
  },
  draft: (t) => {
    readForm(t.closest("form"));
    saveEvent("rascunho");
  },
  delevent: async (t, _, route) => {
    if (confirm("Excluir este evento? Esta ação não pode ser desfeita.")) {
      await api("DELETE", "/events/" + t.dataset.id);
      toast("Evento excluído.");
      if (location.hash == "#/events") return route();
      location.hash = "#/events";
    }
  },
};

export const eventForms = {
  wizard: async (f) => {
    readForm(f);
    const need = {
      1: [["name", "o nome"], ["date", "a data"], ["start_time", "o horário"]],
      2: [["client_id", "o cliente"], ["venue", "o local"]],
    }[W.step] || [];
    const miss = need.find(([k]) => !W.d[k]);
    if (miss) return toast(`Informe ${miss[1]}.`, 1);
    if (W.step < 4) {
      W.step++;
      return wizard();
    }
    await saveEvent(W.d.status && W.d.status != "rascunho" ? W.d.status : "pendente");
  },
};
