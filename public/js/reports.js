import { money, api, errMsg, badge, metricCard, toast, shell } from "./core.js";

export async function reportsView() {
  const r = await api("GET", "/reports/kpis");
  const statuses = r.events.by_status || [];
  shell(
    "reports",
    "Relatórios e Indicadores",
    `<section><h2 class="report-heading">Eventos</h2><div class="cards">${metricCard("Total de eventos", r.events.total)}${metricCard("Confirmados ou concluídos", r.events.confirmed)}${metricCard("Taxa de confirmação", `${r.events.rate}%`)}</div><div class="card report-status"><h3>Eventos por status</h3><div class="scroll"><table class="tbl"><thead><tr><th>Status</th><th>Quantidade</th></tr></thead><tbody>${statuses.map((x) => `<tr><td>${badge(x.status)}</td><td>${x.count}</td></tr>`).join("") || '<tr><td colspan="2" class="note">Ainda não há eventos cadastrados.</td></tr>'}</tbody></table></div></div></section>
      <section><h2 class="report-heading">Financeiro</h2><div class="cards">${metricCard("Recebido", money(r.finances.received))}${metricCard("A receber", money(r.finances.to_receive))}${metricCard("Em atraso", money(r.finances.overdue), "negative")}</div></section>
      <section><h2 class="report-heading">Exportação CSV</h2><div class="cards report-exports"><article class="card"><h3>Relatório de eventos</h3><p class="note">Eventos, clientes, datas, status e valores de contrato.</p><button class="btn ghost" data-act="export" data-type="events">Exportar eventos</button></article><article class="card"><h3>Relatório financeiro</h3><p class="note">Recebimentos, parcelas, vencimentos e status financeiros.</p><button class="btn ghost" data-act="export" data-type="financial">Exportar financeiro</button></article></div></section>`,
  );
}

export const reportActions = {
  export: async (t) => {
    try {
      const r = await fetch(`/api/reports/${encodeURIComponent(t.dataset.type)}/export`);
      if (!r.ok) throw await r.json().catch(() => ({ error: "Falha ao exportar relatório." }));
      const url = URL.createObjectURL(await r.blob()), a = document.createElement("a");
      a.href = url;
      a.download = `relatorio_${t.dataset.type}.csv`;
      document.body.append(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (x) {
      toast(errMsg(x), 1);
    }
  },
};
