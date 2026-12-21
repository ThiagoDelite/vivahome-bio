/* Vivá Home · Formulário "Entre em contato"
   Grava o contato no Supabase (tabela leads) e leva a pessoa para /obrigado.
   Usado em index.html e produtos.html: VivaLead.abrir() ou VivaLead.abrir({ produto: "Nome da peça" }). */
(function () {
  const SUPABASE_URL = "https://fbafioyjrnzifsgxvukm.supabase.co";
  // Chave pública (anon). O banco só aceita INSERIR contatos com ela; ler a lista exige login na área interna.
  const SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZiYWZpb3lqcm56aWZzZ3h2dWttIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQxODI3NjksImV4cCI6MjEwOTc1ODc2OX0.T8ATW-rWoKh9U_d0_sTY0BViZHOJ_FKMqBqCw4ImAsE";
  const WHATS_RESERVA = "5534998672939"; // usado só se o envio falhar

  // ---------- Origem da visita (UTM, gclid, fbclid), guardada na primeira página da sessão ----------
  const CHAVES = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid"];
  const ler = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const gravar = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };
  (function guardarOrigem() {
    const q = new URLSearchParams(location.search), achou = {};
    CHAVES.forEach(k => { if (q.get(k)) achou[k] = q.get(k).slice(0, 200); });
    if (Object.keys(achou).length) gravar("viva_origem", JSON.stringify(achou));
    if (!ler("viva_entrada")) gravar("viva_entrada", JSON.stringify({ pagina: location.pathname, referencia: document.referrer.slice(0, 300) }));
  })();

  // ---------- Estilo e estrutura do formulário ----------
  const css = `
  .vl-dlg { margin: auto; border: 0; padding: 0; width: min(440px, calc(100vw - 32px)); max-height: calc(100svh - 32px); background: #fff; color: #0a0a0a; font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  .vl-dlg::backdrop { background: rgba(10,10,10,.55); }
  .vl-in { padding: 28px 24px 24px; display: grid; gap: 16px; }
  .vl-topo { display: flex; justify-content: space-between; align-items: start; gap: 12px; }
  .vl-topo p { font-size: 10px; font-weight: 500; letter-spacing: .3em; text-transform: uppercase; color: #6b6b6b; margin: 0 0 8px; }
  .vl-topo h2 { font-size: 22px; font-weight: 300; letter-spacing: .12em; text-transform: uppercase; line-height: 1.25; margin: 0; }
  .vl-x { width: 40px; height: 40px; flex: none; border: 1px solid #e4e4e2; background: #fff; font-size: 18px; cursor: pointer; color: #0a0a0a; }
  .vl-sub { font-size: 14px; color: #6b6b6b; margin: -4px 0 0; line-height: 1.5; }
  .vl-peca { font-size: 13px; padding: 10px 12px; background: #f2f2f0; margin: 0; }
  .vl-campo { display: grid; gap: 6px; }
  .vl-campo label { font-size: 10px; font-weight: 500; letter-spacing: .24em; text-transform: uppercase; color: #6b6b6b; }
  .vl-campo input { width: 100%; height: 50px; border: 1px solid #e4e4e2; padding: 0 14px; font: inherit; font-size: 16px; border-radius: 0; -webkit-appearance: none; background: #fff; color: #0a0a0a; }
  .vl-campo input:focus { outline: none; border-color: #0a0a0a; }
  .vl-campo input[aria-invalid="true"] { border-color: #a0463e; }
  .vl-mel { position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden; }
  .vl-erro { font-size: 13px; color: #a0463e; margin: 0; }
  .vl-erro a { color: inherit; }
  .vl-enviar { height: 54px; border: 1px solid #0a0a0a; background: #0a0a0a; color: #fff; font: inherit; font-size: 11px; font-weight: 500; letter-spacing: .28em; text-transform: uppercase; cursor: pointer; }
  .vl-enviar:disabled { opacity: .6; cursor: default; }
  .vl-lgpd { font-size: 11px; color: #6b6b6b; margin: 0; line-height: 1.5; }`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const dlg = document.createElement("dialog");
  dlg.className = "vl-dlg"; dlg.setAttribute("aria-labelledby", "vl-titulo");
  dlg.innerHTML = `<form class="vl-in" id="vl-form" novalidate>
    <div class="vl-topo"><div><p>Atendimento</p><h2 id="vl-titulo">Entre em contato</h2></div><button type="button" class="vl-x" id="vl-fechar" aria-label="Fechar">×</button></div>
    <p class="vl-sub">Deixe seus dados e uma de nossas consultoras entra em contato.</p>
    <p class="vl-peca" id="vl-peca" hidden></p>
    <div class="vl-campo"><label for="vl-nome">Nome</label><input id="vl-nome" name="nome" autocomplete="name" required maxlength="120"></div>
    <div class="vl-campo"><label for="vl-tel">WhatsApp</label><input id="vl-tel" name="telefone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(34) 99999-9999" required maxlength="20"></div>
    <div class="vl-campo"><label for="vl-email">E-mail</label><input id="vl-email" name="email" type="email" inputmode="email" autocomplete="email" required maxlength="160"></div>
    <div class="vl-mel" aria-hidden="true"><label for="vl-site">Site</label><input id="vl-site" name="site" tabindex="-1" autocomplete="off"></div>
    <p class="vl-erro" id="vl-erro" role="alert" hidden></p>
    <button type="submit" class="vl-enviar" id="vl-enviar">Enviar</button>
    <p class="vl-lgpd">Usamos seus dados apenas para o atendimento da Vivá Home. Ao enviar, você concorda em receber o contato de uma consultora.</p>
  </form>`;
  document.body.appendChild(dlg);

  const $ = (id) => document.getElementById(id);
  let produto = "", abertoEm = 0;

  // Máscara simples de telefone brasileiro
  $("vl-tel").addEventListener("input", (e) => {
    let d = e.target.value.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "").slice(0, 11);
    e.target.value = d.length > 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
      : d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
      : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
  });

  function abrir(opts) {
    produto = (opts && opts.produto) || "";
    $("vl-peca").hidden = !produto; $("vl-peca").textContent = produto ? "Peça de interesse: " + produto : "";
    $("vl-erro").hidden = true; $("vl-enviar").disabled = false; $("vl-enviar").textContent = "Enviar";
    abertoEm = Date.now();
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: "abriu_formulario", pagina: location.pathname, produto: produto || undefined });
    setTimeout(() => $("vl-nome").focus(), 50);
  }
  $("vl-fechar").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

  function erro(msg, campo) {
    ["vl-nome", "vl-tel", "vl-email"].forEach(id => $(id).removeAttribute("aria-invalid"));
    if (campo) { $(campo).setAttribute("aria-invalid", "true"); $(campo).focus(); }
    $("vl-erro").innerHTML = msg; $("vl-erro").hidden = false;
  }

  $("vl-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = $("vl-nome").value.trim().replace(/\s+/g, " ");
    const digitos = $("vl-tel").value.replace(/\D/g, "");
    const email = $("vl-email").value.trim().toLowerCase();
    if (nome.length < 2) return erro("Escreva seu nome.", "vl-nome");
    if (digitos.length < 10 || digitos.length > 11) return erro("Confira o WhatsApp com DDD.", "vl-tel");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return erro("Confira o e-mail.", "vl-email");
    // Robôs: campo escondido preenchido ou envio em menos de 2 segundos
    if ($("vl-site").value || Date.now() - abertoEm < 2000) { dlg.close(); return; }

    const btn = $("vl-enviar"); btn.disabled = true; btn.textContent = "Enviando…"; $("vl-erro").hidden = true;
    let origem = {}, entrada = {};
    try { origem = JSON.parse(ler("viva_origem") || "{}"); entrada = JSON.parse(ler("viva_entrada") || "{}"); } catch (x) {}
    const telefone = "+55" + digitos;
    const lead = {
      nome, email, telefone, produto: produto || null,
      pagina: location.pathname, entrada: entrada.pagina || null, referencia: entrada.referencia || null,
      utm_source: origem.utm_source || null, utm_medium: origem.utm_medium || null, utm_campaign: origem.utm_campaign || null,
      utm_content: origem.utm_content || null, utm_term: origem.utm_term || null, gclid: origem.gclid || null, fbclid: origem.fbclid || null
    };
    try {
      const r = await fetch(SUPABASE_URL + "/rest/v1/leads", {
        method: "POST",
        headers: { apikey: SUPABASE_ANON, authorization: "Bearer " + SUPABASE_ANON, "content-type": "application/json", prefer: "return=minimal" },
        body: JSON.stringify(lead)
      });
      if (!r.ok) throw new Error("status " + r.status);
    } catch (x) {
      btn.disabled = false; btn.textContent = "Tentar de novo";
      const msg = encodeURIComponent(`Olá! Sou ${nome} e gostaria de atendimento${produto ? " sobre " + produto : ""}.`);
      return erro(`Não conseguimos enviar agora. Tente de novo ou <a href="https://wa.me/${WHATS_RESERVA}?text=${msg}" target="_blank" rel="noreferrer">fale pelo WhatsApp</a>.`);
    }
    // Dados para a página de obrigado (só nesta aba, nunca no endereço)
    const partes = nome.split(" ");
    gravar("viva_lead", JSON.stringify({ email, telefone, nome: partes[0], sobrenome: partes.slice(1).join(" "), produto, em: Date.now() }));
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: "enviou_formulario", pagina: location.pathname, produto: produto || undefined });
    location.href = "/obrigado";
  });

  window.VivaLead = { abrir };
})();
