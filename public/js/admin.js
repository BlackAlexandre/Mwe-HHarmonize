import { $, state, e, api, errMsg, field, sel, toast, shell } from "./core.js";

const permissionLabels = {
  "users.view": "Listar colaboradores", "users.create": "Convidar colaboradores", "users.edit": "Editar colaboradores", "users.disable": "Ativar, desativar e bloquear", "users.delete": "Remover colaboradores",
  "events.view": "Consultar eventos", "events.create": "Criar eventos", "events.edit": "Editar eventos", "events.delete": "Excluir eventos",
  "clients.view": "Consultar clientes", "clients.create": "Criar clientes", "clients.edit": "Editar clientes", "clients.delete": "Excluir clientes",
  "finance.view": "Consultar financeiro", "finance.create": "Criar lançamentos", "finance.edit": "Editar lançamentos", "finance.delete": "Excluir lançamentos",
  "team.view": "Consultar equipe", "team.create": "Adicionar equipe", "team.edit": "Editar equipe", "team.delete": "Remover equipe",
  "reports.view": "Consultar relatórios", "repertoire.view": "Consultar repertório", "repertoire.edit": "Editar repertório", "settings.view": "Consultar configurações", "settings.edit": "Editar configurações", "audit.view": "Consultar auditoria",
};

export async function adminView() {
  const me = state.me;
  if (me.role !== "admin") {
    location.hash = "#/overview";
    return;
  }
  const data = await api("GET", "/admin/users");
  const rows = data.users || [];
  shell(
    "admin",
    "Colaboradores",
    `<div class="row" style="align-items:start"><form class="card" data-form="invite"><h3>Convidar usuário</h3><p class="note">Enviaremos um convite com validade de 48 horas para a pessoa criar a própria senha.</p>${field("Nome completo *", "name", "", "text", "required maxlength=120")}${field("E-mail *", "email", "", "email", "required maxlength=254")}${sel("Perfil", "role", [["admin", "Administrador"], ["collaborator", "Colaborador"]], "collaborator")}<button class="btn">Enviar convite</button></form><section class="card"><div class="between"><div><h3>Usuários da organização</h3><p class="note">Acesso restrito aos dados desta organização.</p></div><button class="btn ghost" data-act="auditview">Ver auditoria</button></div><div class="scroll"><table class="tbl"><thead><tr><th>Colaborador</th><th>Perfil</th><th>Status</th><th>Último acesso</th><th>Ação</th></tr></thead><tbody>${rows.map((user) => `<tr><td><b>${e(user.name)}</b><br><small>${e(user.email)}</small></td><td>${user.role === "admin" ? "Administrador" : "Colaborador"}</td><td>${user.status === "active" ? "Ativo" : user.status === "blocked" ? "Bloqueado" : user.status === "pending" ? "Convite pendente" : "Desativado"}</td><td>${user.last_login_at ? new Date(user.last_login_at).toLocaleString("pt-BR") : "—"}</td><td>${Number(user.id) === Number(me.id) ? "—" : `<button class="link" data-act="edituser" data-u='${e(JSON.stringify(user))}'>Editar acesso</button>`}</td></tr>`).join("") || '<tr><td colspan="5" class="note">Nenhum usuário cadastrado.</td></tr>'}</tbody></table></div></section></div><section class="card"><h3>Convites pendentes</h3><div class="scroll"><table class="tbl"><thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Validade</th></tr></thead><tbody>${(data.invitations || []).map((invite) => `<tr><td>${e(invite.name)}</td><td>${e(invite.email)}</td><td>${invite.role === "admin" ? "Administrador" : "Colaborador"}</td><td>${new Date(invite.expires_at).toLocaleString("pt-BR")}</td></tr>`).join("") || '<tr><td colspan="4" class="note">Nenhum convite pendente.</td></tr>'}</tbody></table></div></section><section id="admin-audit" class="card" hidden aria-live="polite"></section><dialog id="dlg"></dialog>`,
    "",
  );
}

export const adminActions = {
  edituser: (t) => {
    const user = JSON.parse(t.dataset.u || "{}"), d = $("#dlg"), selected = new Set(user.permissions || []);
    const groups = ["users", "events", "clients", "finance", "team", "reports", "repertoire", "settings", "audit"];
    const labels = { users: "Colaboradores", team: "Equipe", finance: "Financeiro", audit: "Auditoria", reports: "Relatórios", repertoire: "Repertório", settings: "Configurações", clients: "Clientes", events: "Eventos" };
    d.innerHTML = `<h3>Permissões de ${e(user.name)}</h3><form data-form="adminUser"><input type="hidden" name="id" value="${e(user.id)}">${field("Nome", "name", user.name, "text", "required maxlength=120")}${field("E-mail", "email", user.email, "email", "required maxlength=254")}${sel("Perfil", "role", [["collaborator", "Colaborador"], ["admin", "Administrador"]], user.role)}${sel("Status", "status", [["active", "Ativo"], ["disabled", "Desativado"], ["blocked", "Bloqueado"]], user.status)}<fieldset><legend>Permissões do colaborador</legend><p class="note">Permissões desmarcadas ficam negadas, mesmo quando fazem parte do perfil padrão.</p>${groups.map((group) => `<div class="permission-group"><b>${e(labels[group])}</b><div class="row">${Object.keys(permissionLabels).filter((permission) => permission.startsWith(group + ".")).map((permission) => `<label class="chk"><input type="checkbox" name="permission" value="${e(permission)}" ${selected.has(permission) ? "checked" : ""}> ${e(permissionLabels[permission])}</label>`).join("")}</div></div>`).join("")}</fieldset><div class="acts"><button type="button" class="btn ghost" onclick="this.closest('dialog').close()">Cancelar</button><button class="btn">Salvar acesso</button></div></form>`;
    d.showModal();
  },
  auditview: async () => {
    try {
      const rows = await api("GET", "/admin/audit"), target = $("#admin-audit");
      target.hidden = false;
      target.innerHTML = `<h3>Auditoria da organização</h3><div class="scroll"><table class="tbl"><thead><tr><th>Data</th><th>Usuário</th><th>Ação</th><th>Registro</th></tr></thead><tbody>${rows.map((row) => `<tr><td>${new Date(row.created_at).toLocaleString("pt-BR")}</td><td>${e(row.actor_user_id)}</td><td>${e(row.action)}</td><td>${e(row.target_type)} ${e(row.target_id || "")}</td></tr>`).join("") || '<tr><td colspan="4">Nenhuma ação registrada.</td></tr>'}</tbody></table></div>`;
    } catch (x) {
      toast(errMsg(x), 1);
    }
  },
};

export const adminForms = {
  invite: async (f) => {
    const data = Object.fromEntries(new FormData(f));
    try {
      await api("POST", "/admin/invitations", data);
      toast("Convite enviado.");
      f.reset();
      await adminView();
    } catch (x) {
      toast(errMsg(x), 1);
    }
  },
  adminUser: async (f) => {
    const data = Object.fromEntries(new FormData(f));
    data.permissions = [...f.querySelectorAll('input[name="permission"]:checked')].map((input) => input.value);
    try {
      await api("PATCH", "/admin/users/" + encodeURIComponent(data.id), data);
      $("#dlg")?.close();
      toast("Acesso do colaborador atualizado.");
      await adminView();
    } catch (x) {
      toast(errMsg(x), 1);
    }
  },
};
