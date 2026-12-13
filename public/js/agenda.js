import { state, e, iso, pd, add, fmt, mes, api, sel, statusOpts, shell, evRow } from "./core.js";

const DOW = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];

export const groupDays = (ev) => {
  let last = "";
  return ev
    .map((x) => {
      const h =
        x.date != last
          ? ((last = x.date),
            `<h4 class="dayh">${x.date ? pd(x.date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).toUpperCase() + " · " + DOW[pd(x.date).getDay()] + (x.date == iso(new Date()) ? " · Hoje" : "") : "SEM DATA"}</h4>`)
          : "";
      return h + evRow(x);
    })
    .join("");
};

export async function agendaView() {
  const V = state.V;
  const { cur } = V;
  const mode = innerWidth <= 800 && V.mode == "month" ? "list" : V.mode;
  let a, b;
  const f1 = new Date(cur.getFullYear(), cur.getMonth(), 1);
  if (mode == "week") {
    a = add(cur, -((cur.getDay() + 6) % 7));
    b = add(a, 6);
  } else if (mode == "month") {
    a = add(f1, -((f1.getDay() + 6) % 7));
    b = add(a, 41);
  } else {
    a = f1;
    b = new Date(cur.getFullYear(), cur.getMonth() + 1, 0);
  }
  const qs = new URLSearchParams({
    from: V.from && V.from > iso(a) ? V.from : iso(a),
    to: V.to && V.to < iso(b) ? V.to : iso(b),
  });
  if (V.q) qs.set("q", V.q);
  if (V.status) qs.set("status", V.status);
  const ev = await api("GET", "/events?" + qs);
  const today = iso(new Date());
  const tm = (s) => (s ? +s.slice(0, 2) * 60 + +s.slice(3, 5) : null);
  const en = (x) => tm(x.end_time) ?? tm(x.start_time) + 60;
  const conf = new Set();
  ev.forEach((p) =>
    ev.forEach((q) => {
      if (p.id < q.id && p.date && p.date == q.date && p.start_time && q.start_time && p.status != "cancelado" && q.status != "cancelado" && tm(p.start_time) < en(q) && tm(q.start_time) < en(p)) {
        conf.add(p.id);
        conf.add(q.id);
      }
    }),
  );
  const chip = (x) =>
    `<button class="chip s-${x.status}" data-act="open" data-id="${x.id}" title="${e(x.name)}${conf.has(x.id) ? " — conflito de horário" : ""}">${conf.has(x.id) ? "⚠ " : ""}${e(x.start_time || "")} ${e(x.name)}</button>`;
  const by = (d) => ev.filter((x) => x.date == d);
  let grid = "";
  const dn = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
  if (mode == "month") {
    grid = `<div class="grid7">${dn.map((d) => `<div class="dh">${d}</div>`).join("")}${Array.from({ length: 42 }, (_, i) => {
      const d = add(a, i), k = iso(d);
      return `<div class="day ${d.getMonth() != cur.getMonth() ? "dim" : ""} ${k == today ? "today" : ""}" data-act="newday" data-date="${k}"><b>${d.getDate()}</b>${by(k).map(chip).join("")}</div>`;
    }).join("")}</div>`;
  } else if (mode == "week") {
    const days = Array.from({ length: 7 }, (_, i) => add(a, i));
    const rows = ["dia", ...Array.from({ length: 17 }, (_, i) => i + 7)];
    const hr = (x) => (x.start_time ? Math.min(23, Math.max(7, +x.start_time.slice(0, 2))) : "dia");
    grid = `<div class="scroll"><div class="grid7 wk"><div class="dh"></div>${days.map((d, i) => `<div class="dh">${dn[i]} ${d.getDate()}</div>`).join("")}${rows
      .map(
        (h) =>
          `<div class="tl">${h == "dia" ? "Sem hora" : String(h).padStart(2, "0") + ":00"}</div>${days
            .map((d) => {
              const k = iso(d);
              return `<div class="slot" data-act="newday" data-date="${k}" ${h == "dia" ? "" : `data-time="${String(h).padStart(2, "0")}:00"`}>${by(k).filter((x) => hr(x) == h).map(chip).join("")}</div>`;
            })
            .join("")}`,
      )
      .join("")}</div></div>`;
  } else {
    grid = ev.length
      ? `<div class="list">${groupDays(ev)}</div>`
      : '<div class="empty note"><div><b>Nenhum evento neste período</b>Use "Novo evento" ou clique em um dia para criar um compromisso.</div></div>';
  }
  const title = mode == "week" ? `${fmt(iso(a))} – ${fmt(iso(b))}` : mes(cur);
  shell(
    "agenda",
    title,
    `<div class="bar"><button class="btn ghost" data-act="nav" data-n="-1">‹</button><button class="btn ghost" data-act="today">Hoje</button><button class="btn ghost" data-act="nav" data-n="1">›</button>${sel("", "mode", [["month", "Mês"], ["week", "Semana"], ["list", "Lista"]], mode, 'data-o="V" data-k="mode" style="width:auto"')}${V.q || V.status || V.from || V.to ? '<button class="btn ghost" data-act="clearf">Limpar filtros</button>' : ""}<input type="date" data-o="V" data-k="from" value="${e(V.from)}" aria-label="Data inicial"><input type="date" data-o="V" data-k="to" value="${e(V.to)}" aria-label="Data final"><input data-o="V" data-k="q" placeholder="Buscar evento, cliente ou local" value="${e(V.q)}">${sel("", "status", statusOpts, V.status, 'data-o="V" data-k="status" style="width:auto"')}</div>${grid}`,
    `<a class="btn" href="#/event/new">+ Novo evento</a>`,
  );
}

export const agendaActions = {
  clearf: (_, __, route) => {
    Object.assign(state.V, { q: "", status: "", from: "", to: "" });
    route();
  },
  newday: (t) => {
    location.hash = `#/event/new?date=${t.dataset.date}${t.dataset.time ? "&time=" + t.dataset.time : ""}`;
  },
  nav: (t, _, route) => {
    const n = +t.dataset.n;
    const c = state.V.cur;
    state.V.cur = state.V.mode == "week" ? add(c, 7 * n) : new Date(c.getFullYear(), c.getMonth() + n, 1);
    route();
  },
  today: (_, __, route) => {
    state.V.cur = new Date();
    route();
  },
};
