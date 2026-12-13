import { $, state, e, ST, longDate, api, errMsg, field, sel, badge, ini, toast, shell } from "./core.js";

const ic = (p) =>
  `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

const CI = {
  cal: ic('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
  pin: ic('<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0116 0z"/><circle cx="12" cy="10" r="3"/>'),
  phone: ic('<path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8.1 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z"/>'),
  mail: ic('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>'),
};

const ciRow = (i, t) => (t ? `<li>${CI[i]}<span>${e(t)}</span></li>` : "");

export async function clientsView() {
  const C = state.C;
  const cl = await api("GET", `/clients?q=${encodeURIComponent(C.q)}&sort=${C.sort}&status=${C.status || ""}`);
  shell(
    "clients",
    "Clientes",
    `<div class="bar"><input data-o="C" data-k="q" placeholder="Buscar por nome, e-mail ou telefone" value="${e(C.q)}">${sel("", "f", [["", "Todos os clientes"], ["sem", "Sem eventos"], ...Object.entries(ST).filter((k) => k[0] != "rascunho")], C.status, 'data-o="C" data-k="status" aria-label="Filtrar clientes por status de evento"')}${sel("", "sort", [["name", "Nome (A–Z)"], ["recent", "Mais recentes"], ["events", "Mais eventos"]], C.sort, 'data-o="C" data-k="sort" style="width:auto"')}</div><div class="cards client-grid">${cl.map((c) => `<article class="card client-card"><header class="client-top"><span class="client-avatar">${ini(c.name)}</span><div class="client-id"><h3>${e(c.name)}</h3><small>${e(c.ev_type || "Sem evento")}</small></div>${c.ev_status ? badge(c.ev_status) : ""}</header><ul class="client-info">${ciRow("cal", c.ev_date ? longDate(c.ev_date) : "")}${ciRow("pin", c.ev_venue)}${ciRow("phone", c.phone)}${ciRow("mail", c.email)}<li class="muted"><span>${c.n} evento(s)</span></li></ul>${c.notes ? `<p class="client-notes">${e(c.notes)}</p>` : ""}<div class="client-actions"><button type="button" data-act="editclient" data-c='${e(JSON.stringify(c))}' title="Editar" aria-label="Editar cliente ${e(c.name)}">✎</button><button type="button" data-act="delclient" data-id="${c.id}" title="Excluir" aria-label="Excluir cliente ${e(c.name)}">⌫</button></div></article>`).join("") || '<div class="empty note"><div><b>Nenhum cliente encontrado</b>Use o botão "Novo cliente" para começar.</div></div>'}</div><dialog id="dlg"></dialog>`,
    `<button class="btn" data-act="editclient" data-c="{}">+ Novo cliente</button>`,
  );
}

export const clientActions = {
  delclient: async (t, _, route) => {
    if (!confirm("Excluir este cliente?")) return;
    try {
      await api("DELETE", "/clients/" + t.dataset.id);
      toast("Cliente excluído.");
      route();
    } catch (x) {
      toast(errMsg(x), 1);
    }
  },
  editclient: (t) => {
    const c = JSON.parse(t.dataset.c), d = $("#dlg");
    d.innerHTML = `<h3>${c.id ? "Editar" : "Novo"} cliente</h3><form data-form="client"><input type="hidden" name="id" value="${c.id || ""}">${field("Nome *", "name", c.name)}${field("E-mail", "email", c.email, "email")}${field("Telefone", "phone", c.phone, "tel")}<label>Observações<textarea name="notes" rows="3">${e(c.notes)}</textarea></label><div class="acts"><button type="button" class="btn ghost" onclick="this.closest('dialog').close()">Cancelar</button><button class="btn">Salvar</button></div></form>`;
    d.showModal();
  },
};

export const clientForms = {
  client: async (f, route) => {
    const d = Object.fromEntries(new FormData(f)), id = d.id;
    try {
      await api(id ? "PUT" : "POST", "/clients" + (id ? "/" + id : ""), d);
      toast("Cliente salvo.");
      route();
    } catch (x) {
      toast(errMsg(x), 1);
    }
  },
};
