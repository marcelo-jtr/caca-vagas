"use strict";
const $ = (s) => document.querySelector(s);
const CHAVE = "cacaVagas.v1";

// ---------- estado (salvo pelo aplicativo em estado.json, sobrevive a reinícios)
const vazio = () => ({ sid: null, perfil: null, cargos: [], vagas: [], status: {}, candidaturas: {} });
let st = vazio();
let sort = { campo: "compatibilidade", asc: false };
let controlador = null;
let arquivoSel = null;
const APP = () => window.pywebview?.api;     // presente quando roda como aplicativo

async function carregarEstado() {
  try {
    const r = await fetch("/api/estado");
    const j = await r.json();
    if (j && Object.keys(j).length) return Object.assign(vazio(), j, { candidaturas: j.candidaturas || {} });
  } catch { /* servidor indisponível: começa vazio */ }
  try {                                      // migra o que estava salvo no navegador (versões antigas)
    const antigo = JSON.parse(localStorage.getItem(CHAVE) || "null");
    if (antigo) { st = Object.assign(vazio(), antigo); gravarAgora(); return st; }
  } catch { /* nada a migrar */ }
  return vazio();
}
let salvarTimer = 0;
function gravarAgora() {
  clearTimeout(salvarTimer);
  return fetch("/api/estado", { method: "POST", headers: { "Content-Type": "application/json" },
                                body: JSON.stringify(st), keepalive: true }).catch(() => {});
}
function salvar() {
  clearTimeout(salvarTimer);
  salvarTimer = setTimeout(gravarAgora, 400);
}
addEventListener("pagehide", () => { if (salvarTimer) gravarAgora(); });

// no aplicativo, links externos abrem no navegador padrão (e vscode: no VS Code)
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || !APP()) return;
  const href = a.getAttribute("href");
  if (/^(https?:|vscode:)/i.test(href)) { e.preventDefault(); APP().abrir_externo(href); }
});

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const urlSegura = (u) => /^https?:\/\//i.test(u) ? u : "#";

function toast(msg, ms = 4500) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), ms);
}

// =====================================================================
// Painel de processo
// =====================================================================
const proc = {
  stats: { buscas: 0, paginas: 0, vagas: 0, repetidas: 0 },
  fontes: new Map(),
  inicio: 0, timer: 0,
};

function etapa(id, estado, detalhe) {
  const li = document.querySelector(`#etapas li[data-etapa="${id}"]`);
  li.classList.remove("ativo", "ok", "erro");
  if (estado) li.classList.add(estado);
  if (detalhe != null) li.querySelector(".det").textContent = detalhe;
}
function estadoGeral(txt, classe = "") {
  const p = $("#estadoGeral"); p.textContent = txt; p.className = "pill " + classe;
}

function zerarStats() {
  proc.stats = { buscas: 0, paginas: 0, vagas: 0, repetidas: 0 };
  proc.fontes.clear();
  renderStats();
}
function renderStats() {
  $("#sBuscas").textContent = proc.stats.buscas;
  $("#sPaginas").textContent = proc.stats.paginas;
  $("#sVagas").textContent = proc.stats.vagas;
  $("#sRepetidas").textContent = proc.stats.repetidas;
  const top = [...proc.fontes].sort((a, b) => b[1] - a[1]).slice(0, 8);
  $("#fontes").innerHTML = top.map(([d, n]) => `<span class="tag">${esc(d)}<b>${n}</b></span>`).join("");
}

function iniciarRelogio() {
  proc.inicio = Date.now();
  clearInterval(proc.timer);
  const tick = () => {
    const s = Math.floor((Date.now() - proc.inicio) / 1000);
    $("#sTempo").textContent = `⏱ ${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };
  tick(); proc.timer = setInterval(tick, 1000);
}
const pararRelogio = () => clearInterval(proc.timer);

function dominio(u) {
  try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; }
}

const ROTULOS = { busca: "busca", pagina: "página", leitura: "leitura", texto: "claude", pensamento: "raciocínio",
                  vaga: "vaga", lote: "lote", info: "info", aviso: "aviso", erro: "erro" };

function feed(tipo, msg, html) {
  const ol = $("#feed");
  ol.querySelector(".vazio")?.remove();
  const perto = ol.scrollHeight - ol.scrollTop - ol.clientHeight < 60;
  const li = document.createElement("li");
  li.className = tipo;
  const hora = new Date().toLocaleTimeString("pt-BR");
  let corpo;
  if (html != null) corpo = html;
  else if (tipo === "busca") corpo = `“${esc(msg)}”`;
  else if (tipo === "pagina") {
    let cam = "";
    try { const u = new URL(msg); cam = u.pathname + u.search; } catch { /* url inválida */ }
    if (cam.length > 60) cam = cam.slice(0, 59) + "…";
    corpo = `<a href="${esc(urlSegura(msg))}" target="_blank" rel="noopener noreferrer"><span class="dom">${esc(dominio(msg))}</span><span class="cam">${esc(cam)}</span></a>`;
  } else corpo = esc(msg);
  if (tipo === "pensamento" || tipo === "texto") {
    // texto longo: cabeçalho numa linha e o texto abaixo, com parágrafos, recolhido em poucas linhas
    li.classList.add("bloco");
    li.innerHTML = `<time>${hora}</time><div class="txt"><span class="rot">${ROTULOS[tipo]}</span></div>
      <div class="corpo">${corpo}</div>`;
  } else {
    li.innerHTML = `<time>${hora}</time><div class="txt"><span class="rot">${ROTULOS[tipo] || tipo}</span>${corpo}</div>`;
  }
  ol.appendChild(li);
  if (li.classList.contains("bloco")) {
    const c = li.querySelector(".corpo");
    if (c.scrollHeight <= c.clientHeight + 4) li.classList.add("curto");
    else {
      const b = Object.assign(document.createElement("button"), { className: "link mais", textContent: "ver mais" });
      b.addEventListener("click", () => {
        const aberto = li.classList.toggle("aberto");
        b.textContent = aberto ? "ver menos" : "ver mais";
      });
      li.appendChild(b);
    }
  }
  while (ol.children.length > 500) ol.firstElementChild.remove();
  if (perto) ol.scrollTop = ol.scrollHeight;

  if (tipo === "busca") proc.stats.buscas++;
  if (tipo === "pagina") { proc.stats.paginas++; const d = dominio(msg); proc.fontes.set(d, (proc.fontes.get(d) || 0) + 1); }
  renderStats();
}

function feedRodada(n, msg) {
  const ol = $("#feed");
  ol.querySelector(".vazio")?.remove();
  const li = document.createElement("li");
  li.className = "rodada";
  if (n === 1) {
    li.innerHTML = `<b>Rodada 1 · pedido ao headhunter</b>
      <q>Pesquise vagas abertas e recentes para os cargos-alvo, priorizando alta compatibilidade e descartando senioridade incompatível.</q>
      <details><summary class="hint">ver prompt completo</summary><pre>${esc(msg)}</pre></details>`;
  } else {
    li.innerHTML = `<b>Rodada ${n} · você → Claude</b><q>${esc(msg)}</q>`;
  }
  ol.appendChild(li);
  ol.scrollTop = ol.scrollHeight;
}

$("#mostrarPensamento").addEventListener("change", (e) =>
  $("#feed").classList.toggle("sem-pensamento", !e.target.checked));

function limparFeed() { $("#feed").innerHTML = ""; }

// =====================================================================
// Passo 1: currículo + análise (transmitida ao vivo)
// =====================================================================
const drop = $("#drop");
$("#arquivo").addEventListener("change", (e) => escolher(e.target.files[0]));
drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
drop.addEventListener("dragleave", () => drop.classList.remove("over"));
drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); escolher(e.dataTransfer.files[0]); });
function escolher(f) {
  if (!f) return;
  arquivoSel = f;
  drop.classList.add("ok");
  $("#dropTxt").textContent = `📄 ${f.name} (${Math.round(f.size / 1024)} KB) — clique para trocar`;
  etapa("curriculo", "ok", f.name);
  estadoGeral("Pronto para analisar");
}
$("#texto").addEventListener("input", () => {
  if (!arquivoSel && $("#texto").value.trim()) etapa("curriculo", "ok", "Texto colado");
});

$("#btnAnalisar").addEventListener("click", async () => {
  if (!arquivoSel && !$("#texto").value.trim()) return toast("Envie o PDF ou cole o texto do currículo.");
  const fd = new FormData();
  if (arquivoSel) fd.append("arquivo", arquivoSel);
  fd.append("texto", $("#texto").value);
  fd.append("localizacao", $("#local").value);

  const btn = $("#btnAnalisar");
  btn.disabled = true; btn.textContent = "Claude lendo o currículo…";
  limparFeed(); zerarStats(); iniciarRelogio();
  $("#custo").textContent = "";
  etapa("curriculo", "ok", arquivoSel ? arquivoSel.name : "Texto colado");
  etapa("analise", "ativo", "Lendo o currículo (≈1 min)");
  ["cargos", "pesquisa", "continuar", "tabela"].forEach((e) => etapa(e, ""));
  estadoGeral("Analisando", "ativo");

  let recebeu = false, falhou = false;
  try {
    const r = await fetch("/api/analisar", { method: "POST", body: fd });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw new Error(j.detail || `Erro ${r.status}`);
    }
    await lerSSE(r.body, (ev, d) => {
      if (ev === "log") feed(d.tipo, d.msg);
      else if (ev === "erro") { falhou = true; feed("erro", d.msg); toast(d.msg, 8000); if (d.modo_chat) oferecerChat(d.msg); }
      else if (ev === "perfil") {
        recebeu = true;
        st.sid = d.sid; st.perfil = d.perfil;
        st.cargos = d.perfil.cargos.map((c) => ({ titulo: c.titulo, ativo: true }));
        st.local = $("#local").value; st.modalidade = $("#modalidade").value;
        salvar();
        const p = d.perfil;
        etapa("analise", "ok", `${p.senioridade} · ${p.anos_experiencia} anos de experiência`);
        etapa("cargos", "ativo", "Revise os cargos e clique em Buscar vagas");
        feed("info", `Perfil pronto: ${p.cargos.length} cargos sugeridos — ${p.cargos.map((c) => c.titulo).join(", ")}`);
        if (d.usd) $("#custo").textContent = custoTxt(d.usd);
        renderPerfil();
        $("#passo2").scrollIntoView({ behavior: "smooth" });
      }
    });
    if (!recebeu && !falhou) throw new Error("A análise terminou sem devolver o perfil. Tente de novo.");
  } catch (e) {
    falhou = true; toast(e.message); feed("erro", e.message);
  } finally {
    pararRelogio();
    btn.disabled = false; btn.textContent = "Analisar currículo";
    if (!recebeu) { etapa("analise", "erro", "Falhou — veja a atividade abaixo"); estadoGeral("Erro", "erro"); }
    else estadoGeral("Aguardando você", "ativo");
  }
});

// =====================================================================
// Passo 2: perfil e cargos
// =====================================================================
function renderPerfil() {
  const p = st.perfil; if (!p) return;
  $("#passo2").hidden = false;
  $("#perfil").innerHTML = `
    <p class="resumo"><b>${esc(p.nome)}</b> — ${esc(p.resumo)}</p>
    <p class="meta-perfil">${esc(p.senioridade)} · ${esc(p.anos_experiencia)} anos · ${esc(p.localizacao)}
      ${p.idiomas?.length ? "· " + p.idiomas.map(esc).join(", ") : ""}</p>
    <div class="tags">${(p.competencias_chave || []).map((c) => `<span class="tag">${esc(c)}</span>`).join("")}</div>`;
  $("#btnBuscar").closest(".row").hidden = !st.sid;   // perfil vindo do chat: busca é pelo chat
  const box = $("#cargos"); box.innerHTML = "";
  (p.cargos || []).forEach((c, i) => {
    const sel = st.cargos[i] || { titulo: c.titulo, ativo: true };
    const el = document.createElement("div");
    el.className = "cargo" + (sel.ativo ? "" : " off");
    el.innerHTML = `
      <input type="checkbox" ${sel.ativo ? "checked" : ""}>
      <div><input type="text" value="${esc(sel.titulo)}">
        <div class="just">${esc(c.senioridade)} · ${esc(c.justificativa)}</div></div>
      <span class="compat ${classe(c.aderencia)}">${c.aderencia}%</span>`;
    el.querySelector("input[type=checkbox]").addEventListener("change", (e) => {
      sel.ativo = e.target.checked; el.classList.toggle("off", !sel.ativo); salvar(); });
    el.querySelector("input[type=text]").addEventListener("input", (e) => { sel.titulo = e.target.value; salvar(); });
    st.cargos[i] = sel;
    box.appendChild(el);
  });
}

$("#btnBuscar").addEventListener("click", () => buscar());
$("#btnMais").addEventListener("click", () => buscar());
$("#btnParar").addEventListener("click", () => controlador?.abort());

// =====================================================================
// Passo 3: busca com streaming (SSE via fetch)
// =====================================================================
let rodadaAtual = 0;

async function buscar() {
  const cargos = st.cargos.filter((c) => c.ativo && c.titulo.trim()).map((c) => c.titulo.trim());
  if (!cargos.length) return toast("Marque ao menos um cargo.");
  if (!st.sid) return toast("Este perfil veio do chat do claude.ai. Para buscar automaticamente, clique em Analisar currículo; ou continue pelo chat.", 7000);
  const meta = Math.max(5, Math.min(100, +$("#meta").value || 30));
  $("#passo3").hidden = false;
  modoBusca(true);
  const inicio = st.vagas.length;
  rodadaAtual = 0;
  limparFeed(); zerarStats(); iniciarRelogio(); setProgresso(0, meta);
  $("#custo").textContent = "";
  etapa("cargos", "ok", `${cargos.length} cargo(s): ${cargos.join(", ")}`);
  etapa("pesquisa", "ativo", "Iniciando…");
  etapa("continuar", "", `Só se faltar vaga para a meta de ${meta}`);
  etapa("tabela", st.vagas.length ? "ativo" : "", st.vagas.length ? "Atualizando ao vivo" : null);
  estadoGeral("Pesquisando", "ativo");

  let fim = null;
  controlador = new AbortController();
  try {
    const r = await fetch("/api/buscar", {
      method: "POST", signal: controlador.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sid: st.sid, cargos, meta,
        localizacao: $("#local").value || st.local || "",
        modalidade: $("#modalidade").value || st.modalidade || "qualquer",
        ja_vistas: st.vagas.map((v) => ({ empresa: v.empresa, cargo: v.cargo, link: v.link })),
      }),
    });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw new Error(j.detail || `Erro ${r.status}`);
    }
    await lerSSE(r.body, (ev, d) => { if (ev === "fim") fim = d; tratarEvento(ev, d, meta); });
  } catch (e) {
    if (e.name !== "AbortError") { toast(e.message); feed("erro", e.message); }
    else feed("aviso", "Busca interrompida por você.");
  } finally {
    modoBusca(false);
    pararRelogio();
    const n = st.vagas.length - inicio;
    const etapaAtiva = rodadaAtual > 1 ? "continuar" : "pesquisa";
    if (fim && fim.total >= fim.meta) {
      etapa(etapaAtiva, "ok");
      if (rodadaAtual <= 1) { etapa("pesquisa", "ok", `${n} vagas na 1ª rodada`); etapa("continuar", "ok", "Não foi preciso: meta batida"); }
      else etapa("continuar", "ok", `${rodadaAtual} rodadas · meta de ${fim.meta} atingida`);
      estadoGeral("Concluído", "ok");
    } else {
      etapa(etapaAtiva, "erro", fim ? `Parou com ${n} de ${meta} vagas` : `Interrompida com ${n} vagas novas`);
      estadoGeral(fim ? "Concluído (abaixo da meta)" : "Interrompido", fim ? "ok" : "erro");
    }
    etapa("tabela", st.vagas.length ? "ok" : "", st.vagas.length
      ? `${st.vagas.length} vagas · ${n} novas nesta busca` : null);
  }
}

async function lerSSE(body, cb) {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value.replace(/\r\n/g, "\n");
    let i;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const bloco = buf.slice(0, i); buf = buf.slice(i + 2);
      let ev = "message", data = "";
      for (const l of bloco.split("\n")) {
        if (l.startsWith("event: ")) ev = l.slice(7);
        else if (l.startsWith("data: ")) data += l.slice(6);
      }
      if (data) cb(ev, JSON.parse(data));
    }
  }
}

function tratarEvento(ev, d, meta) {
  switch (ev) {
    case "rodada":
      rodadaAtual = d.n;
      feedRodada(d.n, d.msg);
      if (d.n > 1) {
        etapa("pesquisa", "ok", `Rodada 1: ${d.total} vagas`);
        etapa("continuar", "ativo", `Rodada ${d.n} · ${d.total} de ${d.meta} vagas`);
      }
      break;
    case "status":
      setProgresso(d.total, d.meta);
      if (rodadaAtual > 1) etapa("continuar", "ativo", `Rodada ${rodadaAtual} · ${d.total} de ${d.meta} vagas`);
      else if (rodadaAtual === 1) etapa("pesquisa", "ativo", `${d.total} de ${d.meta} vagas · ${proc.stats.buscas} buscas`);
      else etapa("pesquisa", "ativo", d.msg);
      break;
    case "log":
      feed(d.tipo, d.msg);
      if (d.tipo === "busca" && rodadaAtual === 1)
        etapa("pesquisa", "ativo", `Pesquisando: “${d.msg}”`);
      break;
    case "lote":
      proc.stats.repetidas += d.recusadas;
      feed("lote", null, `${d.aceitas} nova(s) registrada(s)` +
        (d.recusadas ? `, ${d.recusadas} repetida(s) descartada(s)` +
          (d.nomes_recusados.length ? ` <span class="hint">(${d.nomes_recusados.map(esc).join("; ")})</span>` : "") : "") +
        ` · total ${d.total}/${d.meta}`);
      break;
    case "custo": $("#custo").textContent = custoTxt(d.usd); break;
    case "vaga":
      d.encontrada_em = new Date().toISOString();
      st.vagas.push(d); salvar(); renderTabela(d.id);
      proc.stats.vagas++;
      feed("vaga", null, `<b>${esc(d.empresa)}</b> — ${esc(d.cargo)} <span class="compat ${classe(d.compatibilidade)}">${d.compatibilidade}%</span>`);
      etapa("tabela", "ativo", `${st.vagas.length} vagas, ordenadas por compatibilidade`);
      break;
    case "erro": toast(d.msg, 8000); feed("erro", d.msg); if (d.modo_chat) oferecerChat(d.msg); break;
    case "fim":
      feed("info", `Concluído: ${d.total} vagas novas (meta ${d.meta}).`);
      $("#custo").textContent = custoTxt(d.usd);
      setProgresso(d.total, d.meta);
      break;
  }
}

const custoTxt = (usd) => `≈ US$ ${usd.toFixed(2)} de uso do plano (não cobrado à parte)`;
function setProgresso(n, meta) { $("#barra").style.width = Math.min(100, (100 * n) / meta) + "%"; }
function modoBusca(on) {
  $("#progresso").classList.toggle("rodando", on);
  $("#btnParar").hidden = !on;
  $("#btnMais").hidden = on || !st.sid;
  $("#btnBuscar").disabled = on;
  $("#btnAnalisar").disabled = on;
}

// =====================================================================
// Tabela
// =====================================================================
const classe = (n) => (n >= 80 ? "c-alta" : n >= 60 ? "c-media" : "c-baixa");
const MODAL = { remoto: "Remoto", hibrido: "Híbrido", presencial: "Presencial", nao_informado: "—" };

["#fTexto", "#fMin", "#fModal", "#fStatus"].forEach((s) => $(s).addEventListener("input", () => {
  $("#fMinV").textContent = $("#fMin").value + "%"; renderTabela(); }));
document.querySelectorAll("th[data-sort]").forEach((th) => th.addEventListener("click", () => {
  const c = th.dataset.sort;
  sort = { campo: c, asc: sort.campo === c ? !sort.asc : c !== "compatibilidade" && c !== "data_publicacao" };
  renderTabela();
}));

function visiveis() {
  const q = $("#fTexto").value.trim().toLowerCase(), min = +$("#fMin").value;
  const mod = $("#fModal").value, stt = $("#fStatus").value;
  const lista = st.vagas.filter((v) =>
    v.compatibilidade >= min && (!mod || v.modalidade === mod) &&
    (!stt || (st.status[v.id] || "nova") === stt) &&
    (!q || `${v.empresa} ${v.cargo} ${v.localizacao} ${v.cargo_alvo}`.toLowerCase().includes(q)));
  const { campo, asc } = sort;
  lista.sort((a, b) => {
    const x = a[campo] ?? "", y = b[campo] ?? "";
    const r = typeof x === "number" ? x - y : String(x).localeCompare(String(y), "pt-BR");
    return (asc ? r : -r) || b.compatibilidade - a.compatibilidade;
  });
  return lista;
}

function renderTabela(destaque) {
  document.querySelectorAll("th[data-sort]").forEach((th) => {
    th.classList.toggle("sorted", th.dataset.sort === sort.campo);
    th.classList.toggle("asc", th.dataset.sort === sort.campo && sort.asc);
  });
  const lista = visiveis();
  const frag = document.createDocumentFragment();
  for (const v of lista) {
    const tr = document.createElement("tr");
    const s = st.status[v.id] || "nova";
    if (v.id === destaque) tr.className = "nova-linha";
    if (s === "descartada") tr.classList.add("descartada");
    tr.innerHTML = `
      <td><span class="compat ${classe(v.compatibilidade)}">${v.compatibilidade}%</span></td>
      <td>${esc(v.empresa)}<div class="fonte">${esc(v.fonte)}</div></td>
      <td><div class="cargo-t"><a href="${esc(urlSegura(v.link))}" target="_blank" rel="noopener noreferrer">${esc(v.cargo)} ↗</a></div>
          <div class="alvo">${esc(v.cargo_alvo)}</div></td>
      <td>${esc(v.localizacao)}<div class="modal">${MODAL[v.modalidade] || "—"}</div></td>
      <td>${v.data_publicacao ? esc(fmtData(v.data_publicacao)) : '<span class="hint">—</span>'}</td>
      <td><ul>${v.motivos.map((m) => `<li>${esc(m)}</li>`).join("")}</ul></td>
      <td class="gaps"><ul>${v.gaps.map((m) => `<li>${esc(m)}</li>`).join("")}</ul></td>
      <td><select data-id="${v.id}">
        ${["nova", "interesse", "candidatei", "descartada"].map((o) =>
          `<option value="${o}" ${o === s ? "selected" : ""}>${o[0].toUpperCase() + o.slice(1)}</option>`).join("")}
      </select>
      ${st.candidaturas?.[v.id]?.enviada_em ? `<div class="enviada">enviada em ${esc(new Date(st.candidaturas[v.id].enviada_em).toLocaleDateString("pt-BR"))}</div>` : ""}
      <button class="link cand" data-cand="${v.id}">${st.candidaturas?.[v.id]?.material ? "Ver candidatura" : "Candidatar"}</button></td>`;
    frag.appendChild(tr);
  }
  const tb = $("#tbody"); tb.replaceChildren(frag);
  $("#vazio").hidden = lista.length > 0;
  $("#contador").textContent = st.vagas.length ? `${lista.length} de ${st.vagas.length}` : "";
  if (typeof atualizarBotaoFila === "function") atualizarBotaoFila();
}
$("#tbody").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-cand]");
  if (b) abrirCandidatura(b.dataset.cand, false);
});
$("#tbody").addEventListener("change", (e) => {
  if (e.target.matches("select[data-id]")) { st.status[e.target.dataset.id] = e.target.value; salvar(); renderTabela(); }
});
function fmtData(s) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); return m ? `${m[3]}/${m[2]}/${m[1]}` : s; }

// ---------- exportar / limpar
$("#btnCsv").addEventListener("click", async () => {
  const cols = ["compatibilidade", "empresa", "cargo", "cargo_alvo", "localizacao", "modalidade",
                "data_publicacao", "link", "motivos", "gaps", "fonte", "status"];
  const cel = (x) => `"${String(x ?? "").replace(/"/g, '""')}"`;
  const linhas = visiveis().map((v) => cols.map((c) =>
    cel(c === "status" ? st.status[v.id] || "nova" : Array.isArray(v[c]) ? v[c].join(" | ") : v[c])).join(";"));
  const texto = [cols.join(";"), ...linhas].join("\r\n");
  const nome = `vagas-${new Date().toISOString().slice(0, 10)}.csv`;
  if (APP()) {                               // aplicativo: janela "Salvar como" do Windows
    const salvo = await APP().salvar_csv(nome, texto);
    if (salvo) toast(`Planilha salva em ${salvo}`);
    return;
  }
  const blob = new Blob(["\ufeff" + texto], { type: "text/csv;charset=utf-8" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: nome });
  a.click(); URL.revokeObjectURL(a.href);
});
$("#btnLimpar").addEventListener("click", () => {
  if (!confirm("Apagar todas as vagas salvas?")) return;
  st.vagas = []; st.status = {}; salvar(); renderTabela();
  etapa("tabela", "", "Motivos e gaps de cada vaga");
});

// =====================================================================
// Tela de verificação: o Claude Code está instalado e logado?
// =====================================================================
const verif = { ultimo: "", timer: 0, entrou: false, rodando: false };

function check(id, estado, det, ajuda) {
  const li = $(id);
  li.className = "check " + estado;
  li.querySelector(".det").innerHTML = det || "";
  const aj = li.querySelector(".ajuda");
  if (aj && ajuda !== undefined) aj.innerHTML = ajuda;
}

const cmdBox = (txt) => `<div class="cmd"><code>${esc(txt)}</code><button data-copiar="${esc(txt)}">Copiar</button></div>`;

function ajudaInstalar(d) {
  return `
    <div class="opcao recomendada">
      <h3>Opção 1 — Instalador oficial <small>recomendado</small></h3>
      <p>Abre uma janela do PowerShell que baixa e instala o Claude Code. Leva cerca de 1 minuto.</p>
      <div class="botoes"><button class="primary" data-acao="instalar">Instalar agora</button>
        <span class="hint">ou cole no PowerShell:</span></div>
      ${cmdBox(d.instalador)}
    </div>
    <div class="opcao">
      <h3>Opção 2 — Extensão do VS Code</h3>
      <p>No VS Code, abra Extensões (Ctrl+Shift+X), procure <b>Claude Code</b> (da Anthropic) e instale.</p>
      <div class="botoes"><a class="botao" href="vscode:extension/anthropic.claude-code">Abrir no VS Code</a></div>
    </div>
    <div class="opcao">
      <h3>Opção 3 — npm (se você já tem Node.js)</h3>
      ${cmdBox("npm install -g @anthropic-ai/claude-code")}
    </div>
    <div class="opcao">
      <h3>Já está instalado em outro lugar?</h3>
      <p>Informe o caminho do <code>claude.exe</code> (ou da pasta onde ele está).</p>
      <div class="cmd"><input id="caminhoManual" placeholder="C:\\caminho\\para\\claude.exe" value="${esc(d.caminho_salvo)}">
        <button data-acao="caminho">Usar este</button></div>
    </div>
    <p class="hint">Depois de instalar, esta tela atualiza sozinha.</p>`;
}

function ajudaLogin(d) {
  const exe = /\s/.test(d.caminho) ? `"${d.caminho}"` : d.caminho;
  return `
    <div class="opcao recomendada">
      <h3>Entre na sua conta Claude</h3>
      <p>Uma janela vai abrir e o navegador vai pedir para você entrar. Use a conta do seu plano Claude
         (Pro, Max, Ultra, Team ou Enterprise): o uso fica incluso no plano. Ao terminar, volte aqui: esta tela atualiza sozinha.</p>
      <div class="botoes"><button class="primary" data-acao="login">Entrar na conta</button>
        <span class="hint">ou rode num terminal:</span></div>
      ${cmdBox(`${exe} auth login`)}
    </div>`;
}

const OPCAO_CHAT = `
    <div class="opcao">
      <h3>Ou use sem Claude Code: pelo chat do claude.ai</h3>
      <p>Funciona em qualquer plano, inclusive o gratuito, sem nenhum custo: o app prepara o pedido, você cola no
         chat do claude.ai e traz a resposta de volta. Não é automático, mas a tabela é a mesma.</p>
      <div class="botoes"><button data-acao="chat">Usar pelo chat</button></div>
    </div>`;

function ajudaGratuito() {
  return `
    <div class="opcao recomendada">
      <h3>Plano gratuito: sem nenhum custo</h3>
      <p>Normalmente o Claude Code não está incluído no plano gratuito. Clique em <b>Começar</b> e o app tenta usá-lo
         mesmo assim; se não funcionar, ele oferece na hora o modo pelo chat do claude.ai.</p>
    </div>${OPCAO_CHAT}`;
}

function ajudaTrocarConta(d) {
  const exe = /\s/.test(d.caminho) ? `"${d.caminho}"` : d.caminho;
  return `
    <div class="opcao recomendada">
      <h3>Entre com a conta do seu plano Claude</h3>
      <p>O uso pela assinatura (Pro, Max, Ultra, Team ou Enterprise) já está incluso no plano. Saia desta conta e entre
         de novo escolhendo <b>conta Claude com assinatura</b> (não a Claude Console/API).</p>
      ${cmdBox(`${exe} auth logout`)}
      <div class="botoes"><button class="primary" data-acao="login">Entrar na conta</button>
        <span class="hint">depois de sair, clique aqui ou rode:</span></div>
      ${cmdBox(`${exe} auth login`)}
    </div>`;
}

function renderVerificacao(d) {
  const assinatura = JSON.stringify(d);
  if (assinatura === verif.ultimo) return;     // não redesenha (preserva o que você digitou)
  verif.ultimo = assinatura;

  if (!d.instalado) {
    const det = d.erro ? esc(d.erro) : "Não encontrei o Claude Code neste computador.";
    check("#chkInstalado", "erro", det, ajudaInstalar(d) + OPCAO_CHAT);
    check("#chkLogin", "pendente", "Aguardando a instalação.", "");
    check("#chkPronto", "pendente", "");
  } else {
    check("#chkInstalado", "ok", `${esc(d.versao)} · ${esc(d.origem)}<br><span title="${esc(d.caminho)}">${esc(d.caminho)}</span>`, "");
    if (d.login === true && d.gratuito) {
      const c = d.conta;
      check("#chkLogin", "aviso", [c.email && esc(c.email), "plano gratuito"].filter(Boolean).join(" · ") +
            `<br>${esc(d.aviso)}`, ajudaGratuito());
    } else if (d.login === true && d.assinatura === false && !d.pronto) {
      check("#chkLogin", "erro", esc(d.erro), ajudaTrocarConta(d));
    } else if (d.login === true) {
      const c = d.conta;
      check("#chkLogin", "ok", [c.email && esc(c.email), c.plano && `plano ${esc(c.plano)}`,
                                c.metodo && esc(c.metodo)].filter(Boolean).join(" · ") || "Conectado", "");
    } else if (d.login === false) {
      check("#chkLogin", "erro", "O Claude Code está instalado, mas não há conta conectada.", ajudaLogin(d) + OPCAO_CHAT);
    } else {
      check("#chkLogin", "aviso", esc(d.erro || "Não consegui confirmar o login."), ajudaLogin(d));
    }
    check("#chkPronto", d.pronto ? "ok" : "pendente",
          d.pronto ? (d.gratuito ? "Pode começar: o app tenta o Claude Code e, se não der, oferece o chat. Custo zero."
                       : "Tudo certo. O app usa este Claude Code e a sua assinatura: nenhum gasto além do plano.") : "");
  }
  $("#btnEntrar").disabled = !d.pronto;

  // resumo no painel de processo
  const info = $("#claudeInfo");
  info.classList.toggle("erro", !d.pronto);
  $("#claudeTxt").textContent = d.pronto
    ? `Claude Code ${d.versao.split(" ")[0]} · ${d.conta.email || "conectado"}`
    : !d.instalado ? "Claude Code não encontrado" : "Claude Code sem login";
}

async function verificar(manual = false) {
  if (verif.rodando) return;
  verif.rodando = true;
  if (manual || !verif.ultimo) {
    $("#verifAuto").textContent = "Verificando…";
    if (!verif.ultimo) ["#chkInstalado", "#chkLogin", "#chkPronto"].forEach((id, i) =>
      check(id, i ? "pendente" : "carregando", i ? "" : "Procurando o Claude Code…"));
  }
  try {
    const r = await fetch("/api/verificar");
    if (!r.ok) throw new Error(`Erro ${r.status}`);
    const d = await r.json();
    renderVerificacao(d);
    clearTimeout(verif.timer);
    if (d.pronto) {
      $("#verifAuto").textContent = "";
      if (!verif.entrou && !d.gratuito) { $("#verifAuto").textContent = "Abrindo…"; verif.timer = setTimeout(fecharVerificacao, 1200); }
    } else if (!$("#verificacao").hidden) {
      $("#verifAuto").textContent = "Verificando de novo a cada 5 s…";
      verif.timer = setTimeout(() => verificar(), 5000);
    }
  } catch (e) {
    $("#verifAuto").textContent = "O servidor do Caça-Vagas não respondeu. Ele ainda está aberto?";
    clearTimeout(verif.timer); verif.timer = setTimeout(() => verificar(), 5000);
  } finally { verif.rodando = false; }
}

function abrirVerificacao() {
  verif.entrou = false; verif.ultimo = "";
  $("#verificacao").hidden = false;
  verificar(true);
}
function fecharVerificacao() {
  clearTimeout(verif.timer);
  verif.entrou = true;
  $("#verificacao").hidden = true;
  $("#verifAuto").textContent = "";
}

$("#btnReverificar").addEventListener("click", () => { verif.ultimo = ""; verificar(true); });
$("#btnEntrar").addEventListener("click", fecharVerificacao);
$("#btnVerAmbiente").addEventListener("click", abrirVerificacao);

$("#verificacao").addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.copiar) {
    await navigator.clipboard.writeText(b.dataset.copiar).catch(() => {});
    b.textContent = "Copiado!"; setTimeout(() => (b.textContent = "Copiar"), 1500);
    return;
  }
  const acao = b.dataset.acao; if (!acao) return;
  if (acao === "chat") { fecharVerificacao(); abrirChat(); return; }
  b.disabled = true;
  try {
    let r;
    if (acao === "caminho") {
      r = await fetch("/api/claude/caminho", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caminho: $("#caminhoManual").value }) });
    } else {
      r = await fetch(`/api/acao/${acao}`, { method: "POST" });
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.detail || `Erro ${r.status}`);
    toast(acao === "instalar" ? "Instalador aberto numa nova janela. Acompanhe por lá."
        : acao === "login" ? "Janela de login aberta. Entre na sua conta pelo navegador."
        : "Caminho salvo.");
    verif.ultimo = ""; verificar(true);
  } catch (err) { toast(err.message, 7000); }
  finally { setTimeout(() => (b.disabled = false), 3000); }
});

// =====================================================================
// Modo pelo chat do claude.ai: sem Claude Code (funciona no plano gratuito, sem custo)
// =====================================================================
const FORMATO_VAGA = `{"empresa": "...", "cargo": "título exato do anúncio", "cargo_alvo": "qual dos 5 cargos ela atende",
 "localizacao": "cidade/estado/país", "modalidade": "remoto | hibrido | presencial | nao_informado",
 "link": "URL direta do anúncio", "data_publicacao": "AAAA-MM-DD ou vazio", "compatibilidade": 0-100,
 "motivos": ["3 motivos concretos, citando o currículo"], "gaps": ["gaps que podem me eliminar"],
 "fonte": "site onde achou"}`;

function preferencias() {
  const pref = [];
  if ($("#local").value.trim()) pref.push(`Localização desejada: ${$("#local").value.trim()}.`);
  if ($("#modalidade").value !== "qualquer") pref.push(`Modalidade preferida: ${$("#modalidade").value}.`);
  return pref.length ? "\n" + pref.join(" ") + "\n" : "";
}

async function textoCurriculo() {
  if ($("#texto").value.trim()) return $("#texto").value.trim();
  if (arquivoSel && /\.(txt|md)$/i.test(arquivoSel.name)) return (await arquivoSel.text()).trim();
  return "";
}

async function pedidoInicial() {
  const cv = await textoCurriculo();
  return `Aja como um headhunter sênior especializado em recolocação. Analise meu currículo e identifique os 5 cargos com maior aderência ao meu perfil. Depois, pesquise na internet vagas abertas e publicadas recentemente para esses cargos.
${preferencias()}
Priorize oportunidades com alta compatibilidade com minha experiência e descarte vagas claramente abaixo ou acima da minha senioridade. Use apenas vagas reais que você encontrou na pesquisa: nunca invente empresa, link ou data, e o link deve levar direto ao anúncio.

Para cada vaga, me entregue: empresa, cargo, localização/remoto, link direto da vaga, data da publicação (quando disponível), compatibilidade de 0 a 100%, 3 motivos pelos quais meu perfil combina e os principais gaps que podem me eliminar. Traga as 10 vagas de maior compatibilidade nesta resposta.

IMPORTANTE: responda SOMENTE com um único bloco de código JSON, sem texto antes ou depois, neste formato:
\`\`\`json
{"perfil": {"nome": "...", "resumo": "2 frases", "senioridade": "...", "anos_experiencia": 0, "localizacao": "...",
  "competencias_chave": ["..."], "idiomas": ["..."],
  "cargos": [{"titulo": "...", "senioridade": "...", "aderencia": 0-100, "justificativa": "1 frase", "termos_busca": ["..."]}]},
 "vagas": [${FORMATO_VAGA}]}
\`\`\`
${cv ? `\nMeu currículo:\n"""\n${cv}\n"""` : "\n(Meu currículo está anexado a esta mensagem.)"}`;
}

function pedidoContinuar() {
  const meta = Math.max(5, Math.min(100, +$("#metaChat").value || 30));
  const ja = st.vagas.slice(-120).map((v) => `- ${v.empresa} — ${v.cargo}`).join("\n");
  return `Agora continue procurando até encontrar pelo menos ${meta} vagas aderentes, sem repetir oportunidades. Já tenho ${st.vagas.length}; não repita nenhuma destas:
${ja || "(nenhuma ainda)"}

Traga mais 10 vagas novas, use outras fontes, variações de título e cidades/remoto. Responda SOMENTE com um bloco de código JSON:
\`\`\`json
{"vagas": [${FORMATO_VAGA}]}
\`\`\``;
}

async function copiarPedido(texto, rotulo) {
  $("#pedidoChat").textContent = texto;
  try { await navigator.clipboard.writeText(texto); toast(`${rotulo} copiado. Cole no chat do claude.ai.`); }
  catch { $("#pedidoChat").closest("details").open = true; toast("Não consegui copiar: selecione o texto do pedido abaixo."); }
  feed("info", `${rotulo} copiado para levar ao claude.ai.`);
}

// ---- leitura tolerante da resposta
const semAcento = (t) => String(t ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const chaveEmp = (e, c) => `${semAcento(e).replace(/[^a-z0-9]+/g, " ").trim()}|${semAcento(c).replace(/[^a-z0-9]+/g, " ").trim()}`;
const PARAMS_ID = ["gh_jid", "jobid", "job_id", "id", "vaga", "currentjobid", "jk", "jobkey"];
function chaveUrl(u) {
  try {
    const x = new URL(String(u).trim());
    const q = [...x.searchParams].filter(([k]) => PARAMS_ID.includes(k.toLowerCase())).sort().map((p) => p.join("=")).join("&");
    return `${x.hostname.replace(/^www\./, "")}${x.pathname.replace(/\/$/, "")}?${q}`.toLowerCase();
  } catch { return String(u).trim().toLowerCase(); }
}

function extrairJson(txt) {
  const bloco = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
  let s = (bloco ? bloco[1] : txt).trim();
  const ini = s.search(/[\[{]/), fim = Math.max(s.lastIndexOf("}"), s.lastIndexOf("]"));
  if (ini < 0 || fim < ini) throw new Error("Não achei o bloco JSON na resposta. Copie a resposta inteira do Claude.");
  s = s.slice(ini, fim + 1).replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, "$1");
  try { return JSON.parse(s); }
  catch {
    throw new Error("A resposta parece cortada ou incompleta. No claude.ai, peça: \"Envie de novo só o bloco JSON, completo\", e cole de novo.");
  }
}

const lista = (x) => Array.isArray(x) ? x.map(String).filter(Boolean)
  : String(x ?? "").split(/\n|;|•/).map((t) => t.replace(/^[-*\d.\s]+/, "").trim()).filter(Boolean);

function normalizarVaga(r) {
  const g = (...k) => { for (const c of k) if (r[c] != null && r[c] !== "") return r[c]; return ""; };
  const link = String(g("link", "url", "link_direto")).trim();
  const empresa = String(g("empresa", "company")).trim(), cargo = String(g("cargo", "titulo", "title")).trim();
  if (!empresa || !cargo || !/^https?:\/\//i.test(link)) return null;
  const m = semAcento(g("modalidade", "remoto"));
  const modalidade = /remot|remote/.test(m) ? "remoto" : /hibrid|hybrid/.test(m) ? "hibrido"
    : /presencial|on.?site/.test(m) ? "presencial" : "nao_informado";
  const compat = Math.max(0, Math.min(100, Math.round(parseFloat(String(g("compatibilidade", "compat", "match")).replace(",", ".")) || 0)));
  return {
    id: Math.random().toString(16).slice(2, 14), empresa, cargo, cargo_alvo: String(g("cargo_alvo")),
    localizacao: String(g("localizacao", "local", "location")), modalidade, link,
    data_publicacao: String(g("data_publicacao", "data", "publicada")), compatibilidade: compat,
    motivos: lista(g("motivos", "motivos_combina")).slice(0, 5), gaps: lista(g("gaps", "riscos")).slice(0, 6),
    fonte: String(g("fonte") || dominio(link)), encontrada_em: new Date().toISOString(), via: "chat",
  };
}

function aplicarPerfil(p) {
  const cargos = (Array.isArray(p.cargos) ? p.cargos : []).map((c) => ({
    titulo: String(c.titulo || c.cargo || ""), senioridade: String(c.senioridade || ""),
    aderencia: Math.max(0, Math.min(100, +c.aderencia || 0)), justificativa: String(c.justificativa || ""),
    termos_busca: lista(c.termos_busca) })).filter((c) => c.titulo).sort((a, b) => b.aderencia - a.aderencia);
  st.perfil = { nome: String(p.nome || "Candidato"), resumo: String(p.resumo || ""), senioridade: String(p.senioridade || ""),
    anos_experiencia: +p.anos_experiencia || 0, localizacao: String(p.localizacao || ""),
    competencias_chave: lista(p.competencias_chave), idiomas: lista(p.idiomas), cargos };
  st.cargos = cargos.map((c) => ({ titulo: c.titulo, ativo: true }));
  st.sid = null;                       // perfil vindo do chat: sem sessão do modo automático
  renderPerfil();
  etapa("analise", "ok", `${st.perfil.senioridade || "Perfil"} · pelo chat do claude.ai`);
  etapa("cargos", "ok", `${cargos.length} cargos: ${cargos.map((c) => c.titulo).join(", ")}`);
}

function importarResposta() {
  const out = $("#chatResultado"); out.className = "hint";
  const txt = $("#respostaChat").value.trim();
  if (!txt) { out.textContent = "Cole a resposta do Claude primeiro."; return; }
  let j;
  try { j = extrairJson(txt); }
  catch (e) { out.className = "hint erro"; out.textContent = e.message; return; }
  if (!Array.isArray(j) && j.perfil) aplicarPerfil(j.perfil);
  const brutas = Array.isArray(j) ? j : Array.isArray(j.vagas) ? j.vagas : [];
  const urls = new Set(st.vagas.map((v) => chaveUrl(v.link))), chaves = new Set(st.vagas.map((v) => chaveEmp(v.empresa, v.cargo)));
  let novas = 0, repetidas = 0, invalidas = 0;
  $("#passo3").hidden = false;
  for (const r of brutas) {
    const v = r && typeof r === "object" ? normalizarVaga(r) : null;
    if (!v) { invalidas++; continue; }
    if (urls.has(chaveUrl(v.link)) || chaves.has(chaveEmp(v.empresa, v.cargo))) { repetidas++; continue; }
    urls.add(chaveUrl(v.link)); chaves.add(chaveEmp(v.empresa, v.cargo));
    st.vagas.push(v); novas++; proc.stats.vagas++;
    feed("vaga", null, `<b>${esc(v.empresa)}</b> — ${esc(v.cargo)} <span class="compat ${classe(v.compatibilidade)}">${v.compatibilidade}%</span>`);
  }
  proc.stats.repetidas += repetidas;
  feed("lote", null, `Resposta do chat: ${novas} nova(s)` + (repetidas ? `, ${repetidas} repetida(s) descartada(s)` : "")
    + (invalidas ? `, ${invalidas} sem empresa/cargo/link válido` : ""));
  st.chat = { rodadas: (st.chat?.rodadas || 0) + 1 };
  salvar(); renderTabela(); renderStats(); atualizarProgressoChat();
  out.className = "hint " + (novas ? "ok" : "erro");
  out.textContent = novas ? `${novas} vaga(s) importada(s).` : "Nenhuma vaga nova nesta resposta.";
  if (novas || repetidas) $("#respostaChat").value = "";
}

function atualizarProgressoChat() {
  const meta = Math.max(5, Math.min(100, +$("#metaChat").value || 30)), n = st.vagas.length;
  $("#btnPedidoContinuar").disabled = !n;
  $("#chatProgresso").textContent = n ? `${n} de ${meta} vagas.` + (n >= meta ? " Meta atingida!" : "") : "";
  setProgresso(n, meta);
  if (n) {
    etapa("pesquisa", "ok", "Pelo chat do claude.ai");
    etapa("continuar", n >= meta ? "ok" : "ativo", `${n} de ${meta} vagas` + (st.chat?.rodadas ? ` · ${st.chat.rodadas} resposta(s)` : ""));
    etapa("tabela", "ok", `${n} vagas, ordenadas por compatibilidade`);
    estadoGeral(n >= meta ? "Concluído" : "Pelo chat", n >= meta ? "ok" : "ativo");
  }
}

async function atualizarAnexo() {
  $("#chatAnexo").textContent = (await textoCurriculo())
    ? "O texto do currículo já vai dentro do pedido."
    : arquivoSel ? `Anexe também o arquivo ${arquivoSel.name} na conversa.` : "Anexe também o seu currículo (PDF) na conversa, ou cole o texto dele no passo 1 acima.";
}

function abrirChat() {
  st.modoChat = true; salvar();
  $("#ofertaChat").hidden = true;
  $("#modoChat").hidden = false;
  atualizarAnexo(); atualizarProgressoChat();
  estadoGeral("Pelo chat", "ativo");
  $("#modoChat").scrollIntoView({ behavior: "smooth" });
}
function oferecerChat(msg) {
  if (!$("#modoChat").hidden) return;
  $("#ofertaTexto").textContent = `${msg} O modo pelo chat do claude.ai funciona em qualquer plano, inclusive o gratuito, sem nenhum custo.`;
  $("#ofertaChat").hidden = false;
  $("#ofertaChat").scrollIntoView({ behavior: "smooth", block: "center" });
}

$("#btnUsarChat").addEventListener("click", abrirChat);
$("#btnOfertaChat").addEventListener("click", abrirChat);
$("#btnSairChat").addEventListener("click", () => { st.modoChat = false; salvar(); $("#modoChat").hidden = true; });
$("#btnPedidoInicial").addEventListener("click", async () => {
  if (!(await textoCurriculo()) && !arquivoSel && !confirm("Você ainda não escolheu o currículo. Copiar o pedido mesmo assim (e anexar o PDF direto no claude.ai)?")) return;
  etapa("curriculo", "ok", arquivoSel ? arquivoSel.name : $("#texto").value.trim() ? "Texto colado" : "Anexado no claude.ai");
  etapa("analise", "ativo", "Aguardando a resposta do chat");
  copiarPedido(await pedidoInicial(), "Pedido inicial");
});
$("#btnPedidoContinuar").addEventListener("click", () => copiarPedido(pedidoContinuar(), "Pedido “continue procurando”"));
$("#btnImportar").addEventListener("click", importarResposta);
$("#metaChat").addEventListener("input", atualizarProgressoChat);
$("#texto").addEventListener("input", () => { if (!$("#modoChat").hidden) atualizarAnexo(); });
$("#arquivo").addEventListener("change", () => setTimeout(atualizarAnexo, 0));

// =====================================================================
// Candidatura assistida: o app prepara o material, você revisa e envia
// =====================================================================
const cand = { atual: null, emFila: false, preparando: new Set() };

const vagaPorId = (id) => st.vagas.find((v) => v.id === id);
const candDe = (id) => (st.candidaturas[id] ||= {});

function filaCandidaturas() {
  return st.vagas.filter((v) => ["nova", "interesse"].includes(st.status[v.id] || "nova") && !st.candidaturas?.[v.id]?.enviada_em)
    .sort((a, b) => b.compatibilidade - a.compatibilidade);
}
function atualizarBotaoFila() {
  const n = filaCandidaturas().length;
  $("#btnFila").textContent = n ? `Fila de candidaturas (${n})` : "Fila de candidaturas";
  $("#btnFila").disabled = !n;
}

function abrirCandidatura(id, emFila) {
  const v = vagaPorId(id); if (!v) return;
  st.candidaturas ||= {};
  cand.atual = id; cand.emFila = emFila;
  const fila = filaCandidaturas(), pos = fila.findIndex((x) => x.id === id);
  $("#candFila").textContent = emFila && pos >= 0 ? `Fila de candidaturas · ${pos + 1} de ${fila.length}` : "Candidatura";
  $("#candTitulo").textContent = `${v.empresa} — ${v.cargo}`;
  $("#candSub").innerHTML = `<span class="compat ${classe(v.compatibilidade)}">${v.compatibilidade}%</span> ${esc(v.localizacao)} · ${MODAL[v.modalidade] || "—"}`;
  $("#candLink").href = urlSegura(v.link);
  $("#candChat").hidden = true;
  $("#candChatRes").textContent = ""; $("#respostaCand").value = "";
  const c = st.candidaturas[id] || {};
  $("#candEnviada").textContent = c.enviada_em ? `Enviada em ${new Date(c.enviada_em).toLocaleString("pt-BR")}` : "";
  $("#btnCandidatei").textContent = c.enviada_em ? "Enviada ✓" : "Marquei: candidatei ✓";
  $("#btnPular").hidden = !emFila;
  statusCand(cand.preparando.has(id) ? "Preparando… acompanhe a atividade no painel Processo." : "");
  renderMaterial();
  $("#candidatura").hidden = false;
  $("#candidatura .gaveta").scrollTop = 0;
}
function fecharCandidatura() { $("#candidatura").hidden = true; cand.atual = null; }
function statusCand(msg, tipo = "") { $("#candStatus").textContent = msg; $("#candStatus").className = "hint " + tipo; }

// "[preencha: ...]" fica destacado no texto lido; nos campos editáveis aparece como está
const comMarcas = (t) => esc(t).replace(/\[preencha:[^\]]*\]/gi, (m) => `<span class="ph">${m}</span>`);

function renderMaterial() {
  const box = $("#candMaterial"), m = st.candidaturas[cand.atual]?.material;
  $("#btnPreparar").textContent = m ? "Preparar de novo" : "Preparar com o Claude";
  if (!m) { box.innerHTML = ""; return; }
  const alertas = m.alertas || [];
  box.innerHTML = `
    ${alertas.length
      ? `<div class="mat alerta"><h3>⚠ Atenção antes de se candidatar</h3><ul>${alertas.map((a) => `<li>${esc(a)}</li>`).join("")}</ul></div>`
      : `<div class="mat seguro"><h3>✓ Nenhum sinal de golpe encontrado</h3><p class="hint" style="margin:0">Mesmo assim, confira a checagem abaixo antes de enviar.</p></div>`}
    ${m.resumo_vaga ? `<p style="margin:0">${esc(m.resumo_vaga)}</p>` : ""}
    <div class="mat"><h3>Carta de apresentação <button data-copiar-campo="carta">Copiar</button></h3>
      <textarea data-campo="carta" rows="12">${esc(m.carta)}</textarea></div>
    <div class="mat"><h3>Mensagem curta ao recrutador <button data-copiar-campo="mensagem">Copiar</button></h3>
      <textarea data-campo="mensagem" rows="4">${esc(m.mensagem)}</textarea></div>
    <div class="mat"><h3>Respostas para o formulário</h3>
      ${(m.respostas || []).map((r, i) => `<div class="qa"><b>${esc(r.pergunta)}</b>
        <div class="linha"><textarea data-resposta="${i}" rows="3">${esc(r.resposta)}</textarea>
        <button data-copiar-resposta="${i}">Copiar</button></div></div>`).join("")}</div>
    <div class="mat"><h3>Destaque estes pontos do currículo</h3><ul>${(m.destaques || []).map((d) => `<li>${comMarcas(d)}</li>`).join("")}</ul></div>
    ${(m.como_lidar_gaps || []).length ? `<div class="mat"><h3>Como lidar com os gaps</h3><ul>${m.como_lidar_gaps.map((d) => `<li>${comMarcas(d)}</li>`).join("")}</ul></div>` : ""}
    <p class="hint" style="margin:0">Trechos <span class="ph">[preencha: …]</span> são dados que o Claude não sabe: complete antes de enviar. Você pode editar tudo acima; fica salvo.</p>`;
}

$("#candMaterial").addEventListener("input", (e) => {
  const m = st.candidaturas[cand.atual]?.material; if (!m) return;
  if (e.target.dataset.campo) m[e.target.dataset.campo] = e.target.value;
  if (e.target.dataset.resposta != null) m.respostas[+e.target.dataset.resposta].resposta = e.target.value;
  salvar();
});
$("#candMaterial").addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const m = st.candidaturas[cand.atual]?.material; if (!m) return;
  const txt = b.dataset.copiarCampo ? m[b.dataset.copiarCampo] : b.dataset.copiarResposta != null ? m.respostas[+b.dataset.copiarResposta].resposta : null;
  if (txt == null) return;
  await navigator.clipboard.writeText(txt).catch(() => {});
  b.textContent = "Copiado!"; setTimeout(() => (b.textContent = "Copiar"), 1400);
  if (/\[preencha:/i.test(txt)) toast("Atenção: o texto copiado ainda tem [preencha: …] para completar.", 6000);
});

function guardarMaterial(id, bruto) {
  const lst = (x) => Array.isArray(x) ? x.map(String).filter(Boolean) : lista(x);
  const m = {
    resumo_vaga: String(bruto.resumo_vaga || ""), carta: String(bruto.carta || ""), mensagem: String(bruto.mensagem || ""),
    respostas: (Array.isArray(bruto.respostas) ? bruto.respostas : []).map((r) => ({
      pergunta: String(r.pergunta || r.question || ""), resposta: String(r.resposta || r.answer || "") })).filter((r) => r.pergunta),
    destaques: lst(bruto.destaques), como_lidar_gaps: lst(bruto.como_lidar_gaps || bruto.gaps), alertas: lst(bruto.alertas),
  };
  if (!m.carta && !m.respostas.length) throw new Error("A resposta não trouxe a carta nem as respostas. Peça de novo no formato JSON.");
  Object.assign(candDe(id), { material: m, gerado_em: new Date().toISOString() });
  salvar(); renderTabela();
  if (cand.atual === id) renderMaterial();
}

async function prepararComClaude() {
  const id = cand.atual, v = vagaPorId(id);
  if (!st.sid) { statusCand("Este perfil veio do chat: prepare pelo chat do claude.ai.", "erro"); abrirCandChat(); return; }
  if (cand.preparando.has(id)) return;
  cand.preparando.add(id);
  statusCand("Preparando… o Claude está lendo o currículo e o anúncio (cerca de 1 min).");
  feed("info", `Preparando a candidatura: ${v.empresa} — ${v.cargo}`);
  try {
    const r = await fetch("/api/candidatura", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sid: st.sid, vaga: { empresa: v.empresa, cargo: v.cargo, link: v.link, localizacao: v.localizacao,
        modalidade: v.modalidade, compatibilidade: v.compatibilidade, motivos: v.motivos, gaps: v.gaps } }) });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw Object.assign(new Error(j.detail || `Erro ${r.status}`), { chat: r.status === 404 }); }
    let ok = false;
    await lerSSE(r.body, (ev, d) => {
      if (ev === "log") { feed(d.tipo, d.msg); if (cand.atual === id && ["pagina", "leitura", "texto"].includes(d.tipo)) statusCand(`Preparando… ${d.tipo === "pagina" ? "lendo " + dominio(d.msg) : d.msg.slice(0, 90)}`); }
      else if (ev === "candidatura") { ok = true; guardarMaterial(id, d.material); feed("info", `Candidatura pronta: ${v.empresa}`); if (d.usd) $("#custo").textContent = custoTxt(d.usd); }
      else if (ev === "erro") { throw Object.assign(new Error(d.msg), { chat: d.modo_chat }); }
    });
    if (!ok) throw new Error("A preparação terminou sem devolver o material. Tente de novo.");
    if (cand.atual === id) statusCand("Pronto. Revise, complete os [preencha: …] e envie pelo site da vaga.", "ok");
  } catch (e) {
    feed("erro", e.message);
    if (cand.atual === id) { statusCand(e.message, "erro"); if (e.chat) abrirCandChat(); }
    else toast(e.message, 7000);
  } finally { cand.preparando.delete(id); }
}

function pedidoCandidaturaChat(v) {
  return `Agora prepare minha candidatura para esta vaga (eu mesmo vou revisar e enviar). Use o meu currículo desta conversa${st.modoChat ? "" : " (se ele não estiver aqui, vou anexá-lo)"} e abra o anúncio para ler os requisitos.

Vaga: ${v.empresa} — ${v.cargo}
Link: ${v.link}
Local: ${v.localizacao || "—"} · ${MODAL[v.modalidade] || "—"}
Por que combina: ${(v.motivos || []).join("; ")}
Gaps: ${(v.gaps || []).join("; ")}

Regras: nunca invente experiências, números ou certificações que não estejam no currículo; dados que você não sabe (pretensão salarial, disponibilidade, CNH, telefone) escreva como "[preencha: ...]"; escreva no idioma do anúncio.

Responda SOMENTE com um bloco de código JSON:
\`\`\`json
{"resumo_vaga": "1-2 frases", "carta": "carta de apresentação de 170-250 palavras", "mensagem": "mensagem curta ao recrutador, até 600 caracteres",
 "respostas": [{"pergunta": "...", "resposta": "..."}], "destaques": ["3-5 pontos do currículo"],
 "como_lidar_gaps": ["..."], "alertas": ["sinais de golpe: pede pagamento, documentos antes da entrevista, só WhatsApp, salário irreal, página não oficial; vazio se nada"]}
\`\`\`
Em "respostas", inclua 6 a 10 perguntas comuns para esta vaga (fale sobre você, por que esta empresa, pretensão salarial, perguntas técnicas dos requisitos).`;
}
function abrirCandChat() { $("#candChat").hidden = false; $("#candChat").scrollIntoView({ behavior: "smooth", block: "nearest" }); }

$("#btnFila").addEventListener("click", () => { const f = filaCandidaturas(); if (f.length) abrirCandidatura(f[0].id, true); });
$("#btnFecharCand").addEventListener("click", fecharCandidatura);
$("#candidatura").addEventListener("click", (e) => { if (e.target.id === "candidatura") fecharCandidatura(); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#candidatura").hidden) fecharCandidatura(); });
$("#btnPreparar").addEventListener("click", prepararComClaude);
$("#btnCandChat").addEventListener("click", abrirCandChat);
$("#btnCopiarCandChat").addEventListener("click", async () => {
  const v = vagaPorId(cand.atual);
  await navigator.clipboard.writeText(pedidoCandidaturaChat(v)).then(() => toast("Pedido copiado. Cole no chat do claude.ai."),
    () => toast("Não consegui copiar o pedido."));
});
$("#btnImportarCand").addEventListener("click", () => {
  const out = $("#candChatRes");
  try {
    const j = extrairJson($("#respostaCand").value);
    guardarMaterial(cand.atual, Array.isArray(j) ? {} : j);
    out.className = "hint"; out.textContent = "Material importado.";
    $("#respostaCand").value = ""; $("#candChat").hidden = true;
    statusCand("Pronto. Revise, complete os [preencha: …] e envie pelo site da vaga.", "ok");
  } catch (e) { out.className = "hint"; out.style.color = "var(--low)"; out.textContent = e.message; }
});
$("#btnCandidatei").addEventListener("click", () => {
  const id = cand.atual, v = vagaPorId(id), c = candDe(id);
  if (c.enviada_em) return;
  const m = c.material;
  if (m && /\[preencha:/i.test(`${m.carta} ${m.mensagem} ${m.respostas.map((r) => r.resposta).join(" ")}`) &&
      !confirm("O material ainda tem trechos [preencha: …]. Você completou isso no formulário da vaga? Marcar como enviada?")) return;
  c.enviada_em = new Date().toISOString();
  st.status[id] = "candidatei";
  salvar(); renderTabela();
  feed("info", `Candidatura enviada por você: ${v.empresa} — ${v.cargo}`);
  toast(`Marcada como enviada: ${v.empresa}.`);
  if (cand.emFila) proximaDaFila(id); else abrirCandidatura(id, false);
});
function proximaDaFila(atual) {
  const f = filaCandidaturas().filter((v) => v.id !== atual);
  if (!f.length) { fecharCandidatura(); toast("Fila de candidaturas concluída!"); return; }
  const ordem = filaCandidaturas(), i = ordem.findIndex((v) => v.id === atual);
  const prox = (i >= 0 && ordem[i + 1]) || f[0];
  abrirCandidatura(prox.id, true);
}
$("#btnPular").addEventListener("click", () => proximaDaFila(cand.atual));

// ---------- inicialização (retoma o que ficou salvo)
abrirVerificacao();
(async () => {
  st = await carregarEstado();
  if (st.local) $("#local").value = st.local;
  if (st.modalidade) $("#modalidade").value = st.modalidade;
  if (st.perfil) {
    etapa("curriculo", "ok", "Analisado numa sessão anterior");
    etapa("analise", "ok", `${st.perfil.senioridade} · ${st.perfil.anos_experiencia} anos de experiência`);
    etapa("cargos", st.vagas.length ? "ok" : "ativo", st.vagas.length ? null : "Revise os cargos e clique em Buscar vagas");
    estadoGeral(st.vagas.length ? "Pronto" : "Aguardando você", st.vagas.length ? "ok" : "ativo");
  }
  if (st.vagas.length) {
    etapa("pesquisa", "ok", "Buscas anteriores");
    etapa("tabela", "ok", `${st.vagas.length} vagas salvas`);
    $("#passo3").hidden = false; modoBusca(false);
  }
  renderPerfil();
  renderTabela();
  if (st.modoChat) abrirChat();
})();
