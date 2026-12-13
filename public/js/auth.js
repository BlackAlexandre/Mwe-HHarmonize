import { app, state, api, errMsg, field, toast, shell } from "./core.js";

const authCard = (inner, split) => {
  app.innerHTML = split
    ? `<div class="login"><section class="brand"><div><div class="logo">MWE Harmonize</div><p>Gestão de Eventos Musicais</p></div><div><blockquote>“Cada evento merece uma experiência musical inesquecível.”</blockquote><p>Centralize agenda, clientes, repertório, equipe e financeiro em um só lugar.</p><ul><li>Agenda integrada</li><li>Clientes e propostas</li><li>Financeiro e relatórios</li></ul></div><small>MWE Harmonize · Feito para equipes musicais</small></section><section class="pane"><div class="card">${inner}</div></section></div>`
    : `<div class="auth"><div class="card"><div class="logo dark">Harmonize</div>${inner}</div></div>`;
};

export function loginView(forgot) {
  if (forgot)
    return authCard(
      `<h2>Recuperar acesso</h2><p>Informe seu e-mail para receber o link de redefinição.</p><form data-form="forgot">${field("E-mail", "email", "", "email", "required")}<button class="btn">Enviar link</button></form><p id="msg" class="note" role="status"></p><a href="#/login">Voltar ao login</a>`,
    );
  authCard(
    `<small class="eyebrow">ACESSO SEGURO</small><h2>Bem-vindo de volta</h2><p class="note">Entre com seus dados para acessar a MWE Harmonize.</p><form data-form="login">${field("E-mail", "email", "", "email", 'required autocomplete="username" placeholder="nome@empresa.com"')}<label>Senha<span class="pw"><input name="password" type="password" required autocomplete="current-password" placeholder="••••••••"><button type="button" class="eye" data-act="showpw" aria-label="Mostrar senha">◉</button></span></label><div class="between"><label class="chk"><input type="checkbox" name="remember"> Manter conectado</label><a href="#/forgot"><b>Esqueci minha senha</b></a></div><div id="msg" class="errtxt" role="alert"></div><button class="btn wide">Entrar</button></form><p><b>Primeiro acesso?</b><br><span class="note">Solicite suas credenciais ao administrador responsável pela equipe.</span></p>`,
    true,
  );
}

export const resetView = (t) =>
  authCard(
    `<h2>Nova senha</h2><form data-form="reset"><input type="hidden" name="token" value="${t}">${field("Nova senha (mín. 12 caracteres)", "password", "", "password", "required minlength=12 maxlength=1024")}<div id="msg" class="errtxt"></div><button class="btn">Redefinir</button></form>`,
  );

export function inviteView(token) {
  if (!/^[a-f0-9]{64}$/.test(token))
    return authCard(`<h2>Convite inválido</h2><p class="note">Este convite está inválido ou expirado. Solicite um novo ao administrador.</p>`);
  authCard(
    `<small class="eyebrow">PRIMEIRO ACESSO</small><h2>Ative sua conta</h2><p class="note">Crie uma senha com pelo menos 12 caracteres.</p><form data-form="acceptInvite"><input type="hidden" name="token" value="${token}">${field("Senha", "password", "", "password", "required minlength=12 maxlength=1024 autocomplete=new-password")}<div id="msg" class="errtxt" role="alert"></div><button class="btn wide">Ativar conta</button></form>`,
  );
}

export function accountView() {
  const me = state.me;
  shell(
    "account",
    "Minha conta",
    `<div class="row" style="align-items:start"><form class="card" data-form="profile"><h3>Dados de acesso</h3>${field("Nome", "name", me.name)}${field("E-mail", "email", me.email, "email")}<button class="btn">Salvar</button></form><form class="card" data-form="password"><h3>Alterar senha</h3>${field("Senha atual", "current", "", "password", 'autocomplete="current-password"')}${field("Nova senha (mín. 12 caracteres)", "password", "", "password", 'minlength=12 maxlength=1024 autocomplete=new-password"')}${field("Confirmar nova senha", "confirm", "", "password", 'autocomplete="new-password"')}<button class="btn">Alterar senha</button></form></div>`,
  );
}

export const authActions = {
  showpw: (t) => {
    const i = t.previousElementSibling;
    i.type = i.type == "password" ? "text" : "password";
    t.setAttribute("aria-label", i.type == "password" ? "Mostrar senha" : "Ocultar senha");
  },
  logout: async (_, __, route) => {
    await api("POST", "/auth/logout");
    location.hash = "#/login";
    route();
  },
};

export const authForms = {
  login: async (f, route) => {
    const d = Object.fromEntries(new FormData(f));
    d.remember = !!d.remember;
    try {
      await api("POST", "/auth/login", d);
      location.hash = "#/overview";
      route();
    } catch (x) {
      document.querySelector("#msg").textContent = errMsg(x);
    }
  },
  forgot: async (f) => {
    try {
      const r = await api("POST", "/auth/forgot", Object.fromEntries(new FormData(f)));
      document.querySelector("#msg").textContent = r.message;
    } catch (x) {
      document.querySelector("#msg").textContent = errMsg(x);
    }
  },
  reset: async (f) => {
    try {
      await api("POST", "/auth/reset", Object.fromEntries(new FormData(f)));
      toast("Senha redefinida. Faça login.");
      location.hash = "#/login";
    } catch (x) {
      document.querySelector("#msg").textContent = errMsg(x);
    }
  },
  acceptInvite: async (f, route) => {
    try {
      await api("POST", "/invitations/accept", Object.fromEntries(new FormData(f)));
      toast("Conta ativada. Entre com seu e-mail e senha.");
      location.hash = "#/login";
      route();
    } catch (x) {
      document.querySelector("#msg").textContent = errMsg(x);
    }
  },
  profile: async (f, route) => {
    try {
      await api("PUT", "/account", Object.fromEntries(new FormData(f)));
      toast("Dados atualizados.");
      route();
    } catch (x) {
      toast(errMsg(x), 1);
    }
  },
  password: async (f) => {
    try {
      await api("PUT", "/account/password", Object.fromEntries(new FormData(f)));
      toast("Senha alterada.");
      f.reset();
    } catch (x) {
      toast(errMsg(x), 1);
    }
  },
};
