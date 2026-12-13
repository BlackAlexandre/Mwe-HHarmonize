import { $, state, e, fmt, formatConfiguredDate, api, errMsg, field, sel, toast, shell } from "./core.js";

const REP_MOMENTS = [
  ["entrada", "Entrada"],
  ["assinaturas", "Assinaturas"],
  ["saida", "Saída"],
  ["coquetel", "Coquetel"],
  ["outro", "Outro"],
  ["recepcao", "Recepção"],
  ["noiva", "Entrada da Noiva"],
  ["noivo", "Entrada do Noivo"],
  ["padrinhos", "Entrada dos Padrinhos"],
  ["assinatura", "Assinatura"],
];

const momentName = (key) => REP_MOMENTS.find(([value]) => value === key)?.[1] || key;
const repKey = (eventId, moment) => `${eventId}|${moment}`;

function openRepSong(song = {}) {
  const R = state.R, d = $("#dlg");
  d.innerHTML = `<h3>${song.id ? "Editar" : "Adicionar"} música</h3><form data-form="repSong"><input type="hidden" name="id" value="${e(song.id || "")}">${sel("Evento *", "evento", (R.events || []).map((event) => [String(event.id), event.name]), song.evento || R.eventId)}${sel("Momento *", "momento", REP_MOMENTS, song.momento || "recepcao")}${field("Ordem *", "ordem", song.ordem || 1, "number", 'required min="1" step="1"')}${field("Música *", "music", song.music || "", "text", "required maxlength=180")}${field("Artista / performer", "art", song.art || "", "text", "maxlength=180")}${field("Compositor", "compo", song.compo || "", "text", "maxlength=180")}${field("Instrumentação", "instru", song.instru || "", "text", "maxlength=240")}<label>Observações<textarea name="obs" rows="3" maxlength="2000">${e(song.obs || "")}</textarea></label>${field("Link de referência", "link", song.link || "", "url", 'maxlength=2000 placeholder="https://..."')}<div class="acts"><button type="button" class="btn ghost" onclick="this.closest('dialog').close()">Cancelar</button><button class="btn">Salvar música</button></div></form>`;
  d.showModal();
}

async function saveRepertoire(data, route) {
  try {
    const saved = await api("PUT", "/repertorios", {
      musicas: data.musicas.filter((song) => !song.legacy),
      duracoes: data.duracoes,
      statusEventos: data.statusEventos,
    });
    state.R.data = saved;
    toast("Repertório salvo.");
    await route();
    return true;
  } catch (x) {
    toast(errMsg(x), 1);
    return false;
  }
}

export async function repertoireView() {
  const R = state.R;
  const [data, events, settings] = await Promise.all([
    api("GET", "/repertorios"),
    api("GET", "/events"),
    api("GET", "/configuracoes"),
  ]);
  R.data = data;
  R.events = events;
  R.settings = settings;
  if (!events.some((event) => String(event.id) === String(R.eventId)))
    R.eventId = events.length ? String(events[0].id) : "";
  const event = events.find((item) => String(item.id) === String(R.eventId));
  const eventSongs = data.musicas.filter((song) => song.evento === String(R.eventId));
  const query = R.q.trim().toLocaleLowerCase("pt-BR");
  const groups = REP_MOMENTS.map(([moment]) => [
    moment,
    eventSongs.filter(
      (song) =>
        song.momento === moment &&
        [momentName(moment), song.music, song.art, song.compo, song.instru, song.obs].join(" ").toLocaleLowerCase("pt-BR").includes(query),
    ),
  ]).filter(([, songs]) => songs.length);
  const status = data.statusEventos[R.eventId] || "pendente";
  const eventDate = event?.date ? fmt(event.date) : "";
  const dateText = formatConfiguredDate(event?.date, R.settings?.formato) || eventDate;
  const eventDetails = [dateText, event?.start_time, event?.venue].filter(Boolean).join(" · ");
  const body = event
    ? `<div class="rep-toolbar"><div class="rep-event-select">${sel("Evento", "eventId", events.map((x) => [String(x.id), x.name]), R.eventId, 'data-o="R" data-k="eventId"')}</div><div class="rep-event-meta"><span>${e(eventDetails || "Sem data ou local informados")}</span><span class="rep-approval ${status}">${status === "aprovado" ? "Aprovado" : "Pendente de aprovação"}</span><button class="btn ghost" data-act="editRepStatus">Alterar status</button></div></div>
      <div class="bar rep-search"><input data-o="R" data-k="q" type="search" placeholder="Buscar música, artista ou momento" value="${e(R.q)}"><button class="btn" data-act="newRepSong">+ Adicionar música</button></div>
      <div class="rep-groups">${groups.map(([moment, songs]) => {
        const key = repKey(R.eventId, moment);
        const duration = data.duracoes[key];
        const ordered = [...songs].sort((a, b) => a.ordem - b.ordem);
        return `<section class="card rep-group" data-moment="${e(moment)}"><header class="rep-group-head"><div><h2>${e(momentName(moment))}</h2><p class="note">${ordered.length} música(s)${duration ? ` · Aproximadamente ${duration} min` : ""}</p></div><button class="btn ghost" data-act="editRepDuration" data-moment="${e(moment)}">${duration ? "Editar duração" : "Definir duração"}</button></header><div class="rep-song-list">${ordered.map((song) => `<article class="rep-song"><div class="rep-song-order">${song.ordem}</div><div class="rep-song-info"><h3>${e(song.music)}</h3><p>${e(song.art)}${song.compo ? ` · ${e(song.compo)}` : ""}</p>${song.instru ? `<small>Instrumentação: ${e(song.instru)}</small>` : ""}${song.obs ? `<small>${e(song.obs)}</small>` : ""}${song.legacy ? '<span class="rep-legacy">Já cadastrado em Eventos · somente leitura aqui</span>' : ""}</div><div class="rep-song-actions">${song.link ? `<button class="btn ghost" data-act="playRepSong" data-song='${e(JSON.stringify(song))}'>Reproduzir</button>` : ""}${song.legacy ? `<a class="btn ghost" href="#/event/${e(song.evento)}/edit">Abrir evento</a>` : `<button class="btn ghost" data-act="editRepSong" data-id="${song.id}">Editar</button><button class="btn danger" data-act="deleteRepSong" data-id="${song.id}">Excluir</button>`}</div></article>`).join("")}</div></section>`;
      }).join("") || `<div class="card empty note"><div><b>${query ? "Nenhuma música encontrada" : "Nenhuma música neste evento"}</b>${query ? "Altere a busca ou limpe o filtro." : "Adicione músicas para organizar o repertório por momento."}</div></div>`}</div>
      <dialog id="dlg"></dialog><dialog id="rep-player"><button class="btn ghost" data-act="closeRepPlayer">Fechar</button><h2 id="rep-player-title"></h2><div id="rep-player-content"></div><p id="rep-player-message" class="note"></p><a id="rep-player-link" class="btn ghost" target="_blank" rel="noopener noreferrer">Abrir referência</a></dialog>`
    : `<div class="card empty note"><div><b>Nenhum evento disponível</b>Cadastre um evento antes de organizar o repertório.</div></div>`;
  shell(
    "repertoire",
    "Repertório",
    body,
    event ? `<span class="badge s-${status === "aprovado" ? "confirmado" : "pendente"}">${status === "aprovado" ? "Aprovado" : "Pendente de aprovação"}</span>` : "",
  );
}

export const repertoireActions = {
  newRepSong: () => openRepSong({ evento: state.R.eventId, momento: "recepcao", ordem: 1 }),
  editRepSong: (t) => {
    const song = state.R.data.musicas.find((item) => String(item.id) === String(t.dataset.id));
    if (song && !song.legacy) openRepSong(song);
  },
  deleteRepSong: async (t, _, route) => {
    if (!confirm("Excluir esta música do repertório?")) return;
    await saveRepertoire(
      { ...state.R.data, musicas: state.R.data.musicas.filter((song) => song.legacy || String(song.id) !== String(t.dataset.id)) },
      route,
    );
  },
  editRepDuration: (t) => {
    const R = state.R, moment = t.dataset.moment, key = repKey(R.eventId, moment), d = $("#dlg");
    d.innerHTML = `<h3>Duração de ${e(momentName(moment))}</h3><form data-form="repDuration"><input type="hidden" name="moment" value="${e(moment)}">${field("Duração aproximada em minutos *", "minutes", R.data.duracoes[key] || "", "number", 'required min="1" max="1440" step="1"')}<div class="acts"><button type="button" class="btn ghost" onclick="this.closest('dialog').close()">Cancelar</button><button class="btn">Salvar</button></div></form>`;
    d.showModal();
  },
  editRepStatus: () => {
    const R = state.R, d = $("#dlg"), status = R.data.statusEventos[R.eventId] || "pendente";
    d.innerHTML = `<h3>Aprovação do repertório</h3><form data-form="repStatus"><div class="field"><label>Status</label><select name="status"><option value="pendente" ${status === "pendente" ? "selected" : ""}>Pendente</option><option value="aprovado" ${status === "aprovado" ? "selected" : ""}>Aprovado</option></select></div><div class="acts"><button type="button" class="btn ghost" onclick="this.closest('dialog').close()">Cancelar</button><button class="btn">Salvar</button></div></form>`;
    d.showModal();
  },
  playRepSong: (t) => {
    const song = JSON.parse(t.dataset.song || "{}");
    let url;
    try { url = new URL(song.link); } catch { return toast("Referência inválida.", 1); }
    if (!["http:", "https:"].includes(url.protocol)) return toast("Referência inválida.", 1);
    const d = $("#rep-player"), content = $("#rep-player-content"), link = $("#rep-player-link");
    $("#rep-player-title").textContent = song.music || "Referência";
    content.replaceChildren();
    $("#rep-player-message").textContent = "A referência será aberta em uma nova aba quando o formato não puder ser reproduzido aqui.";
    link.href = url.href;
    const audio = /\.(mp3|wav|ogg|m4a)(\?.*)?$/i.test(url.pathname + url.search);
    const yt = url.hostname === "youtu.be" || url.hostname.endsWith("youtube.com");
    if (audio) {
      const player = document.createElement("audio");
      player.controls = true;
      player.src = url.href;
      content.append(player);
      $("#rep-player-message").textContent = "";
    } else if (yt) {
      const id = url.hostname === "youtu.be" ? url.pathname.slice(1) : url.searchParams.get("v");
      if (id && /^[\w-]{6,20}$/.test(id)) {
        const frame = document.createElement("iframe");
        frame.title = "Player de referência";
        frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
        frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
        frame.allowFullscreen = true;
        content.append(frame);
        $("#rep-player-message").textContent = "";
      }
    }
    d.showModal();
  },
  closeRepPlayer: () => $("#rep-player").close(),
};

export const repertoireForms = {
  repSong: async (f, route) => {
    const R = state.R, form = Object.fromEntries(new FormData(f)), id = form.id;
    const song = {
      id: id ? Number(id) : null,
      evento: form.evento,
      momento: form.momento,
      ordem: Number(form.ordem),
      music: form.music.trim(),
      art: form.art.trim(),
      compo: form.compo.trim(),
      instru: form.instru.trim(),
      obs: form.obs.trim(),
      link: form.link.trim(),
      legacy: false,
    };
    const songs = R.data.musicas.filter((item) => item.legacy || String(item.id) !== String(id));
    try {
      await saveRepertoire({ ...R.data, musicas: [...songs, song] }, route);
      $("#dlg")?.close();
    } catch (x) {
      toast(errMsg(x), 1);
    }
  },
  repDuration: async (f, route) => {
    const R = state.R, form = Object.fromEntries(new FormData(f));
    const duracoes = { ...R.data.duracoes, [repKey(R.eventId, form.moment)]: Number(form.minutes) };
    if (!Number.isInteger(Number(form.minutes)) || Number(form.minutes) < 1) return toast("Informe uma duração válida.", 1);
    await saveRepertoire({ ...R.data, duracoes }, route);
    $("#dlg")?.close();
  },
  repStatus: async (f, route) => {
    const R = state.R, { status } = Object.fromEntries(new FormData(f));
    await saveRepertoire({ ...R.data, statusEventos: { ...R.data.statusEventos, [R.eventId]: status } }, route);
    $("#dlg")?.close();
  },
};
