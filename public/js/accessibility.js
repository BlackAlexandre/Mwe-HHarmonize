import { $, toast, shell } from "./core.js";

const A11Y_STORAGE_KEY = "mwe-acessibilidade";
const A11Y_DEFAULTS = { tamanho: "1", contraste: false, foco: false, animacoes: false, alertas: false };

const readA11yPreferences = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(A11Y_STORAGE_KEY));
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return { ...A11Y_DEFAULTS };
    return {
      tamanho: ["1", "1.25", "1.5"].includes(String(saved.tamanho)) ? String(saved.tamanho) : A11Y_DEFAULTS.tamanho,
      contraste: typeof saved.contraste === "boolean" ? saved.contraste : false,
      foco: typeof saved.foco === "boolean" ? saved.foco : false,
      animacoes: typeof saved.animacoes === "boolean" ? saved.animacoes : false,
      alertas: typeof saved.alertas === "boolean" ? saved.alertas : false,
    };
  } catch {
    return { ...A11Y_DEFAULTS };
  }
};

export let a11yPreferences = readA11yPreferences();

export function applyA11yPreferences() {
  document.documentElement.style.setProperty("--a11y-scale", a11yPreferences.tamanho);
  document.body.classList.toggle("a11y-high-contrast", a11yPreferences.contraste);
  document.body.classList.toggle("a11y-focus-always", a11yPreferences.foco);
  document.body.classList.toggle("a11y-reduce-motion", a11yPreferences.animacoes);
  document.body.classList.toggle("a11y-visual-alerts", a11yPreferences.alertas);
}

function syncA11yControls() {
  document.querySelectorAll("[data-pref]").forEach((control) => {
    control.setAttribute("aria-checked", String(!!a11yPreferences[control.dataset.pref]));
  });
  document.querySelectorAll('input[name="a11ySize"]').forEach((radio) => {
    radio.checked = radio.value === a11yPreferences.tamanho;
  });
}

export function accessibilityView() {
  const sizeOptions = [["1", "100%"], ["1.25", "125%"], ["1.5", "150%"]];
  const toggle = (key, title, description) =>
    `<div class="a11y-option"><div class="a11y-option-copy"><b id="a11y-label-${key}">${title}</b><small>${description}</small></div><button type="button" class="a11y-switch" role="switch" aria-checked="${a11yPreferences[key]}" aria-labelledby="a11y-label-${key}" data-act="toggleA11y" data-pref="${key}"></button></div>`;
  shell(
    "accessibility",
    "Acessibilidade",
    `<div class="a11y-layout"><aside class="card a11y-aside" aria-label="Informações de acessibilidade"><small class="eyebrow">PREFERÊNCIAS PESSOAIS</small><b>Privacidade</b><p>Estas preferências são aplicadas neste navegador e não alteram as configurações de outras pessoas.</p><span class="a11y-pill">Navegação por teclado ativa</span></aside><div class="a11y-content">
      <section class="card a11y-intro"><span class="a11y-mark" aria-hidden="true">Aa</span><div><h2>Preferências inclusivas</h2><p>Ajustes pessoais para leitura, navegação e compreensão da interface.</p></div></section>
      <section class="card a11y-section" aria-labelledby="a11y-reading"><h2 id="a11y-reading">Leitura e percepção</h2><p class="note">Ajustes visuais para facilitar a leitura sem remover informações.</p>
        <div class="a11y-option"><div class="a11y-option-copy"><b id="a11y-label-size">Tamanho do texto</b><small>Escolha uma escala confortável para a interface.</small></div><fieldset class="a11y-segmented" role="radiogroup" aria-labelledby="a11y-label-size"><legend class="sr-only">Tamanho do texto</legend>${sizeOptions.map(([value, label]) => `<label><input type="radio" name="a11ySize" value="${value}" ${a11yPreferences.tamanho === value ? "checked" : ""}><span>${label}</span></label>`).join("")}</fieldset></div>
        ${toggle("contraste", "Contraste reforçado", "Aumenta o contraste de textos, bordas e controles.")}
        ${toggle("foco", "Foco sempre visível", "Destaca o elemento selecionado durante a navegação por teclado.")}
      </section>
      <section class="card a11y-section" aria-labelledby="a11y-interaction"><h2 id="a11y-interaction">Interação e movimento</h2><p class="note">Controle animações e mantenha mensagens claras.</p>
        ${toggle("animacoes", "Reduzir animações", "Remove transições e movimentos que não sejam essenciais.")}
        ${toggle("alertas", "Alertas visuais e por texto", "Mensagens também são anunciadas por leitores de tela e identificadas por texto.")}
        <div class="a11y-option"><div class="a11y-option-copy"><b>Navegação por teclado</b><small>Use Tab e Shift + Tab para percorrer os controles.</small></div><span class="a11y-pill">Ativa</span></div>
      </section>
      <section class="card a11y-section a11y-reader" aria-labelledby="a11y-readers"><div><h2 id="a11y-readers">Leitores de tela</h2><p class="note">Controles com rótulos descritivos e estados anunciados. A interface mantém indicadores além da cor.</p></div><span class="a11y-pill">Preparado</span></section>
      <div class="a11y-actions"><button type="button" class="btn ghost" data-act="restoreA11y">Restaurar padrão</button><span id="a11y-status" class="note" role="status" aria-live="polite"></span><button type="button" class="btn" data-act="saveA11y">Salvar preferências</button></div>
    </div></div><button type="button" class="a11y-fab" data-act="a11yShortcut" aria-label="Ir para as preferências de acessibilidade" title="Acessibilidade"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="4.5" r="1.8"/><path d="m5 8 7 1.5L19 8M12 10v4.5M9 21l3-6.5 3 6.5"/></svg></button>`,
  );
}

export const a11yActions = {
  toggleA11y: (t) => {
    const key = t.dataset.pref;
    if (!Object.hasOwn(A11Y_DEFAULTS, key)) return;
    a11yPreferences[key] = !a11yPreferences[key];
    t.setAttribute("aria-checked", String(a11yPreferences[key]));
    applyA11yPreferences();
  },
  restoreA11y: () => {
    a11yPreferences = { ...A11Y_DEFAULTS };
    syncA11yControls();
    applyA11yPreferences();
    const status = $("#a11y-status");
    if (status) status.textContent = "Padrão restaurado. Salve para manter esta escolha.";
    toast("Padrão restaurado. Salve para manter esta escolha.");
  },
  saveA11y: () => {
    try {
      localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(a11yPreferences));
      const status = $("#a11y-status");
      if (status) status.textContent = "Preferências salvas neste navegador.";
      toast("Preferências de acessibilidade salvas.");
    } catch {
      const status = $("#a11y-status");
      if (status) status.textContent = "Não foi possível salvar no navegador.";
      toast("Não foi possível salvar. Verifique as permissões do navegador.", 1);
    }
  },
  a11yShortcut: () => {
    $(".a11y-intro")?.scrollIntoView?.({ behavior: a11yPreferences.animacoes ? "auto" : "smooth", block: "start" });
    $('input[name="a11ySize"]:checked')?.focus();
  },
};
