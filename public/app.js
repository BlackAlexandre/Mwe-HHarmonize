import { state, api, errMsg, toast } from "./js/core.js";
import { loginView, resetView, inviteView, accountView, authActions, authForms } from "./js/auth.js";
import { overviewView } from "./js/overview.js";
import { agendaView, agendaActions } from "./js/agenda.js";
import { clientsView, clientActions, clientForms } from "./js/clients.js";
import { eventsView, eventRoute, eventActions, eventForms } from "./js/events.js";
import { teamView, teamActions, teamForms } from "./js/team.js";
import { repertoireView, repertoireActions, repertoireForms } from "./js/repertoire.js";
import { financesView, financeActions, financeForms } from "./js/finances.js";
import { reportsView, reportActions } from "./js/reports.js";
import { settingsView, settingsForms } from "./js/settings.js";
import { accessibilityView, a11yPreferences, applyA11yPreferences, a11yActions } from "./js/accessibility.js";
import { adminView, adminActions, adminForms } from "./js/admin.js";

applyA11yPreferences();

export async function route() {
  const [p, qs] = (location.hash.slice(2) || "overview").split("?");
  const q = new URLSearchParams(qs || "");
  const s = p.split("/");
  try {
    state.me = await api("GET", "/auth/me");
  } catch {
    state.me = null;
  }
  if (!state.me && s[0] === "invite") return inviteView(q.get("token") || "");
  if (!state.me) return s[0] == "reset" ? resetView(q.get("token")) : loginView(s[0] == "forgot");
  if (["login", "forgot", "reset"].includes(s[0])) return (location.hash = "#/overview");

  const views = {
    overview: overviewView,
    agenda: agendaView,
    clients: clientsView,
    events: eventsView,
    team: teamView,
    repertoire: repertoireView,
    finances: financesView,
    reports: reportsView,
    settings: settingsView,
    accessibility: accessibilityView,
    admin: adminView,
    account: accountView,
    event: () => eventRoute(s, q),
  };

  const f = views[s[0]] || overviewView;
  try {
    await f();
  } catch (x) {
    toast(errMsg(x), 1);
  }
}

addEventListener("hashchange", route);
route();

const A = {
  ...authActions,
  ...agendaActions,
  ...clientActions,
  ...eventActions,
  ...teamActions,
  ...repertoireActions,
  ...financeActions,
  ...reportActions,
  ...a11yActions,
  ...adminActions,
};

const FORMS = {
  ...authForms,
  ...clientForms,
  ...eventForms,
  ...teamForms,
  ...repertoireForms,
  ...financeForms,
  ...settingsForms,
  ...adminForms,
};

document.addEventListener("click", (ev) => {
  const t = ev.target.closest("[data-act]");
  if (t) A[t.dataset.act]?.(t, ev, route);
});

document.addEventListener("submit", (ev) => {
  const f = ev.target.closest("[data-form]");
  if (f) {
    ev.preventDefault();
    FORMS[f.dataset.form]?.(f, route);
  }
});

document.addEventListener("change", async (ev) => {
  const t = ev.target;
  if (t.name === "a11ySize" && t.checked) {
    a11yPreferences.tamanho = ["1", "1.25", "1.5"].includes(t.value) ? t.value : "1";
    applyA11yPreferences();
  }
  if (t.dataset.o) {
    state[t.dataset.o][t.dataset.k] = t.value;
    state.E.page = 1;
    route();
  }
  if (t.dataset.chg == "status") {
    try {
      await api("PATCH", `/events/${t.dataset.id}/status`, { status: t.value });
      toast("Status atualizado.");
      route();
    } catch (x) {
      toast(errMsg(x), 1);
      route();
    }
  }
});
