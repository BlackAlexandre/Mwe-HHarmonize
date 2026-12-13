import { api, ST, shell, evRow } from "./core.js";

export async function overviewView() {
  const o = await api("GET", "/overview");
  const box = (l, n) => `<div class="card"><p class="note">${l}</p><h2>${n}</h2></div>`;
  shell(
    "overview",
    "Visão Geral",
    `<div class="cards">${box("Eventos", o.events)}${box("Clientes", o.clients)}${o.byStatus.map((x) => box(ST[x.status] || x.status, x.n)).join("")}</div><h2 style="margin:24px 0 12px">Próximos eventos</h2><div class="list">${o.upcoming.map((x) => evRow(x)).join("") || '<p class="note">Nenhum evento futuro. <a href="#/event/new">Criar evento</a></p>'}</div>`,
    '<a class="btn" href="#/event/new">+ Novo evento</a>',
  );
}
