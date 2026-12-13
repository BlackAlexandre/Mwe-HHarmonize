import { $, state, e, api, errMsg, field, sel, toast, shell } from "./core.js";

export async function settingsView() {
  const me = state.me;
  const loaded = await api("GET", "/configuracoes");
  const data = {
    nome: "", exibicao: "", email: me?.email || "", telefone: "", idioma: "pt-BR",
    moeda: "BRL", formato: "dd/mm/aaaa", fuso: "America/Sao_Paulo",
    novosEventos: true, vencimentos: true, escalas: false,
    ...loaded,
  };
  const checkbox = (name, title, desc) =>
    `<label class="setting-toggle"><span><b>${title}</b><small>${desc}</small></span><input type="checkbox" name="${name}" ${data[name] ? "checked" : ""}></label>`;
  shell(
    "settings",
    "Configurações",
    `<section class="card settings-account"><div><small>Conta conectada</small><h2>${e(me.name || "Usuário")}</h2><p class="note">${e(me.email || "")}</p></div><span class="badge s-confirmado">Sessão ativa</span></section>
      <form data-form="settings" class="settings-form"><section class="card"><h2>Perfil da empresa</h2><p class="note">Esses dados são independentes das credenciais de login.</p><div class="settings-grid">${field("Nome da empresa *", "nome", data.nome, "text", "required maxlength=120")}${field("Nome de exibição *", "exibicao", data.exibicao, "text", "required maxlength=120")}${field("E-mail corporativo *", "email", data.email, "email", "required maxlength=254")}${field("Telefone com DDD *", "telefone", data.telefone, "tel", 'required inputmode="numeric" maxlength=11 placeholder="11999999999"')}</div></section>
      <section class="card"><h2>Preferências</h2><div class="settings-grid">${sel("Idioma", "idioma", [["pt-BR", "Português (Brasil)"]], data.idioma)}${sel("Moeda", "moeda", [["BRL", "BRL — Real brasileiro"], ["USD", "USD — Dólar americano"], ["EUR", "EUR — Euro"]], data.moeda)}${sel("Formato de data", "formato", [["dd/mm/aaaa", "dd/mm/aaaa"], ["mm/dd/aaaa", "mm/dd/aaaa"], ["aaaa-mm-dd", "aaaa-mm-dd"]], data.formato)}${sel("Fuso horário", "fuso", [["America/Sao_Paulo", "Brasília (UTC−3)"], ["America/Manaus", "Manaus (UTC−4)"], ["America/Rio_Branco", "Rio Branco (UTC−5)"], ["America/Noronha", "Fernando de Noronha (UTC−2)"]], data.fuso)}</div><p class="note">A moeda e o fuso são preferências e não convertem valores ou horários automaticamente.</p></section>
      <section class="card"><h2>Notificações</h2><p class="note">Preferências para alertas dos módulos correspondentes.</p>${checkbox("novosEventos", "Novos eventos e propostas", "Avisos sobre novos cadastros e propostas.")}${checkbox("vencimentos", "Vencimentos financeiros", "Avisos sobre parcelas próximas ou em atraso.")}${checkbox("escalas", "Alterações de escala", "Avisos sobre equipe e disponibilidade.")}</section><div class="acts"><span id="settings-message" class="note" role="status"></span><button class="btn">Salvar configurações</button></div></form>`,
  );
}

export const settingsForms = {
  settings: async (f) => {
    const form = Object.fromEntries(new FormData(f));
    for (const key of ["novosEventos", "vencimentos", "escalas"]) form[key] = f.elements.namedItem(key).checked;
    try {
      await api("PUT", "/configuracoes", form);
      const status = $("#settings-message");
      if (status) status.textContent = "Configurações salvas.";
      toast("Configurações salvas.");
    } catch (x) {
      toast(errMsg(x), 1);
    }
  },
};
