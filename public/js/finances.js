import { $, state, e, FIN_ST, fmt, money, api, errMsg, field, sel, badge, financeStatusOpts, metricCard, toast, shell } from "./core.js";

export async function financesView() {
  const F = state.F;
  const qs = new URLSearchParams(Object.entries(F).filter(([, value]) => value));
  const data = await api("GET", "/finances?" + qs);
  const rows = data.items || [];
  const kpi = data.kpi || {};
  shell(
    "finances",
    "Financeiro",
    `<div class="cards finance-kpis">${metricCard("Recebido", money(kpi.received))}${metricCard("A receber", money(kpi.to_receive))}${metricCard("Em atraso", money(kpi.overdue), "negative")}</div>
      <div class="bar" style="margin-top:16px"><input data-o="F" data-k="q" placeholder="Buscar lançamento ou evento" value="${e(F.q)}">${sel("", "status", financeStatusOpts, F.status, 'data-o="F" data-k="status" aria-label="Filtrar por status financeiro"')}<input type="date" data-o="F" data-k="from" value="${e(F.from)}" aria-label="Vencimento a partir de"><input type="date" data-o="F" data-k="to" value="${e(F.to)}" aria-label="Vencimento até">${Object.values(F).some(Boolean) ? '<button class="btn ghost" data-act="clearfin">Limpar filtros</button>' : ""}</div>
      <div class="card"><div class="between finance-title"><h3>Lançamentos financeiros</h3><span class="note">${rows.length} lançamento(s)</span></div><div class="scroll"><table class="tbl finance-table"><thead><tr><th>Descrição / Evento</th><th>Parcela</th><th>Vencimento</th><th>Valor</th><th>Status</th><th>Ações</th></tr></thead><tbody>${rows.map((x) => `<tr><td><b>${e(x.description)}</b><br><small>${e(x.event_name || "Sem evento vinculado")}${x.client_name ? " · " + e(x.client_name) : ""}</small></td><td>${e(x.installment || "—")}</td><td>${fmt(x.due_date)}${x.paid_date ? `<br><small>Recebido em ${fmt(x.paid_date)}</small>` : ""}</td><td><b>${money(x.amount)}</b></td><td>${badge(x.status)}</td><td class="nw"><button class="link" data-act="editfin" data-f='${e(JSON.stringify(x))}'>Editar</button> · <button class="link" data-act="delfin" data-id="${x.id}">Excluir</button></td></tr>`).join("") || '<tr><td colspan="6"><div class="empty note"><div><b>Nenhum lançamento encontrado</b>Adicione um recebimento ou valor a receber.</div></div></td></tr>'}</tbody></table></div></div><dialog id="dlg"></dialog>`,
    '<button class="btn" data-act="editfin" data-f="{}">+ Novo lançamento</button>',
  );
}

export const financeActions = {
  clearfin: (_, __, route) => {
    Object.assign(state.F, { q: "", status: "", from: "", to: "" });
    route();
  },
  editfin: async (t) => {
    const item = JSON.parse(t.dataset.f || "{}"), events = await api("GET", "/events"), d = $("#dlg");
    d.innerHTML = `<h3>${item.id ? "Editar" : "Novo"} lançamento</h3><form data-form="finance"><input type="hidden" name="id" value="${item.id || ""}">${field("Descrição *", "description", item.description || "", "text", "required maxlength=180")}<div class="row">${field("Valor (R$) *", "amount", item.amount ?? "", "number", 'required min="0.01" step="0.01"')}${sel("Evento vinculado", "event_id", [["", "Sem evento"], ...events.map((x) => [x.id, `${x.name}${x.date ? " · " + fmt(x.date) : ""}`])], item.event_id ?? "")}</div><div class="row">${field("Vencimento *", "due_date", item.due_date || "", "date", "required")}${field("Parcela", "installment", item.installment || "", "text", 'placeholder="Ex.: 2 de 4" maxlength=60')}</div><div class="row">${sel("Status", "status", Object.entries(FIN_ST), item.status || "pendente")}${field("Data do recebimento", "paid_date", item.paid_date || "", "date")}</div><p class="note">Para marcar como recebido, informe a data do recebimento.</p><div class="acts"><button type="button" class="btn ghost" onclick="this.closest('dialog').close()">Cancelar</button><button class="btn">Salvar lançamento</button></div></form>`;
    d.showModal();
  },
  delfin: async (t, _, route) => {
    if (!confirm("Excluir este lançamento financeiro?")) return;
    try {
      await api("DELETE", "/finances/" + t.dataset.id);
      toast("Lançamento excluído.");
      route();
    } catch (x) {
      toast(errMsg(x), 1);
    }
  },
};

export const financeForms = {
  finance: async (f, route) => {
    const d = Object.fromEntries(new FormData(f)), id = d.id;
    d.amount = Number(String(d.amount).replace(",", "."));
    d.event_id = d.event_id || null;
    d.paid_date = d.paid_date || null;
    try {
      await api(id ? "PUT" : "POST", "/finances" + (id ? "/" + id : ""), d);
      toast("Lançamento salvo.");
      route();
    } catch (x) {
      toast(errMsg(x), 1);
    }
  },
};
