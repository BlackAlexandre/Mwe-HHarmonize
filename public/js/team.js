import { $, state, e, api, errMsg, field, sel, ini2, toast, shell } from "./core.js";

const TEAM_ROLES = ["Músico", "Técnico", "Mídia", "Administrativo"];

export async function teamView() {
  const TM = state.TM;
  const all = await api("GET", "/team");
  const term = TM.q.trim().toLowerCase();
  const ym = new Date().toISOString().slice(0, 7);
  const rows = all.filter(
    (x) =>
      (!TM.role || x.role == TM.role) &&
      (!term || [x.name, x.role, x.phone, x.status].join(" ").toLowerCase().includes(term)),
  );
  const stat = (l, v, i) => `<article class="card tstat"><div><small>${l}</small><strong>${v}</strong></div><i aria-hidden="true">${i}</i></article>`;
  shell(
    "team",
    "Equipe",
    `<div class="cards stats4">${stat("Total cadastrado", all.length, "▦")}${stat("Ativos", all.filter((x) => x.status == "ativo").length, "✓")}${stat("Este mês", all.filter((x) => (x.created_at || "").startsWith(ym)).length, "◷")}${stat("Inativos", all.filter((x) => x.status == "inativo").length, "!")}</div><div class="card" style="margin-top:16px"><div class="bar"><input type="search" data-o="TM" data-k="q" placeholder="Buscar cadastro" aria-label="Buscar cadastro" value="${e(TM.q)}">${sel("", "r", [["", "Todos"], ...TEAM_ROLES.map((r) => [r, r])], TM.role, 'data-o="TM" data-k="role" aria-label="Filtrar por função"')}</div><div class="scroll"><table class="tbl"><thead><tr><th>Integrante</th><th>Função</th><th>Telefone</th><th>Status</th><th style="text-align:right">Ações</th></tr></thead><tbody>${rows.map((m) => `<tr><td><div class="person"><span class="avatar">${e(ini2(m.name))}</span><b>${e(m.name)}</b></div></td><td>${e(m.role)}</td><td>${e(m.phone)}</td><td><span class="badge ${m.status == "ativo" ? "s-confirmado" : "off"}">${m.status == "ativo" ? "Ativo" : "Inativo"}</span></td><td><div class="actions"><button type="button" data-act="editmember" data-c='${e(JSON.stringify(m))}' title="Editar" aria-label="Editar ${e(m.name)}">✎</button><button type="button" data-act="delmember" data-id="${m.id}" title="Excluir" aria-label="Excluir ${e(m.name)}">⌫</button></div></td></tr>`).join("") || '<tr><td colspan="5"><div class="empty note"><div><b>Nenhum cadastro encontrado</b>Use o botão de novo cadastro para começar.</div></div></td></tr>'}</tbody></table></div></div><dialog id="dlg"></dialog>`,
    '<button class="btn" data-act="editmember" data-c="{}">+ Novo cadastro</button>',
  );
}

export const teamActions = {
  editmember: (t) => {
    const m = JSON.parse(t.dataset.c), d = $("#dlg");
    d.innerHTML = `<h3>${m.id ? "Editar" : "Novo"} cadastro</h3><form data-form="member"><input type="hidden" name="id" value="${m.id || ""}">${field("Nome completo *", "name", m.name, "text", "required")}${sel("Função", "role", TEAM_ROLES.map((r) => [r, r]), m.role || "Músico")}${field("Telefone *", "phone", m.phone, "tel", "required")}${sel("Status", "status", [["ativo", "Ativo"], ["inativo", "Inativo"]], m.status || "ativo")}<div class="acts"><button type="button" class="btn ghost" onclick="this.closest('dialog').close()">Cancelar</button><button class="btn">Salvar</button></div></form>`;
    d.showModal();
  },
  delmember: async (t, _, route) => {
    if (!confirm("Deseja excluir este cadastro?")) return;
    try {
      await api("DELETE", "/team/" + t.dataset.id);
      toast("Cadastro excluído.");
      route();
    } catch (x) {
      toast(errMsg(x), 1);
    }
  },
};

export const teamForms = {
  member: async (f, route) => {
    const d = Object.fromEntries(new FormData(f));
    try {
      await api(d.id ? "PUT" : "POST", "/team" + (d.id ? "/" + d.id : ""), d);
      toast("Cadastro salvo com sucesso.");
      route();
    } catch (x) {
      toast(errMsg(x), 1);
    }
  },
};
