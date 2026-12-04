import * as d from "./dados.js";
import { $, el, fotoSegura, svgQR } from "./comum.js";
const telas = ["login", "negado", "lista", "edicao", "textos"];
let atual = null, qrAtual = null;
function ver(t) { for (const x of telas) $(`#${x}`).hidden = x !== t; scrollTo(0, 0); }
function msg(t = "", erro = false) { const m = $("#msg"); m.textContent = t; m.classList.toggle("erro", erro); if (t) m.scrollIntoView({ block: "nearest" }); }
async function tentar(f, botao) {
  msg(); if (botao) botao.disabled = true;
  try { await f(); } catch (e) { msg(e.message || "Algo deu errado. Tente de novo.", true); }
  finally { if (botao) botao.disabled = false; }
}
async function abrir() {
  const a = await d.acesso();
  if (a === "fora") return ver("login");
  if (a === "sem-acesso") return ver("negado");
  await desenhar(); ver("lista");
}
async function desenhar() {
  const l = await d.listarTodas();
  $("#obras").replaceChildren(...(l.length ? l.map(linha) : [el("p", {}, "Nenhuma obra ainda. Toque em Nova obra para começar.")]));
}
function linha(o) {
  const b = (t, f) => el("button", { class: "claro", type: "button", onclick: (e) => f(e.currentTarget) }, t);
  return el("article", { class: "linha" }, el("img", { src: fotoSegura(o.foto), alt: "" }),
    el("div", {}, el("h3", {}, o.titulo), o.artesao || "Artesão não informado", " ",
      el("span", { class: `selo ${o.publicada ? "ok" : "neutro"}` }, o.publicada ? "Publicada" : "Oculta"), " ", o.exemplo && el("span", { class: "selo" }, "Exemplo")),
    el("div", { class: "acoes" }, b("Editar", () => editar(o)), b("QR Code", () => abrirQR(o)),
      b(o.publicada ? "Ocultar" : "Publicar", (x) => tentar(async () => {
        await d.salvarObra({ id: o.id, codigo: o.codigo, publicada: !o.publicada }); await desenhar(); msg(o.publicada ? "Obra ocultada." : "Obra publicada.");
      }, x)), b("Apagar", () => pedirApagar(o))));
}
const campos = ["titulo", "artesao", "material", "ano", "local", "resumo", "historia", "frase"];
function editar(o) {
  msg(); atual = o; const f = $("#f-obra"); f.reset();
  for (const c of campos) f.elements[c].value = o?.[c] ?? "";
  f.elements.publicada.checked = o?.publicada ?? false; f.elements.exemplo.checked = o?.exemplo ?? false;
  $("#previa").hidden = !o?.foto; if (o?.foto) $("#previa").src = fotoSegura(o.foto);
  $("#t-edicao").textContent = o ? "Editar obra" : "Nova obra"; ver("edicao");
}
$("#f-obra").addEventListener("submit", (e) => {
  e.preventDefault(); const f = e.target;
  tentar(async () => {
    const o = Object.fromEntries(campos.map((c) => [c, f.elements[c].value.trim()]));
    if (!o.titulo) throw new Error("Escreva o título da obra.");
    o.publicada = f.elements.publicada.checked; o.exemplo = f.elements.exemplo.checked; o.foto = atual?.foto ?? "";
    const arq = f.elements.arquivo.files[0], antiga = o.foto;
    if (arq) { msg("Enviando a foto…"); o.foto = await d.enviarFoto(arq); }
    try { await d.salvarObra(atual ? { ...o, id: atual.id, codigo: atual.codigo } : o); }
    catch (erro) { if (arq) await d.apagarFoto(o.foto).catch(() => {}); throw erro; }
    if (arq && antiga) await d.apagarFoto(antiga).catch(() => {});
    await desenhar(); ver("lista"); msg("Obra salva.");
  }, e.submitter);
});
function pedirApagar(o) {
  $("#t-apagar").textContent = o.titulo; const dlg = $("#d-apagar"); dlg.showModal();
  $("#confirma").onclick = () => { dlg.close(); tentar(async () => { await d.apagarObra(o); await desenhar(); msg("Obra apagada."); }); };
}
$("#desiste").onclick = () => $("#d-apagar").close();
function abrirQR(o) {
  const link = d.linkObra(o.codigo); qrAtual = { ...svgQR(link), nome: `qrcode-${o.codigo}` };
  $("#t-qr").textContent = o.titulo; $("#qr").innerHTML = qrAtual.svg; $("#link-qr").textContent = link;
  const problema = d.demo ? "Modo demonstração: não imprima este código." : !d.enderecoPronto() ? "Preencha ENDERECO_SITE em js/config.js antes de imprimir." : o.exemplo ? "Obra de exemplo: não imprima." : !o.publicada ? "Publique a obra para o código funcionar." : "";
  $("#aviso-qr").textContent = problema; $("#png").disabled = $("#svg").disabled = !!problema; $("#d-qr").showModal();
}
function baixar(url, nome) { el("a", { href: url, download: nome }).click(); }
$("#png").onclick = () => {
  const n = qrAtual.q.getModuleCount(), t = 24, c = document.createElement("canvas"); c.width = c.height = (n + 8) * t;
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.width); x.fillStyle = "#000";
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (qrAtual.q.isDark(i, j)) x.fillRect((j + 4) * t, (i + 4) * t, t, t);
  baixar(c.toDataURL("image/png"), qrAtual.nome + ".png");
};
$("#svg").onclick = () => { const u = URL.createObjectURL(new Blob([qrAtual.svg], { type: "image/svg+xml" })); baixar(u, qrAtual.nome + ".svg"); setTimeout(() => URL.revokeObjectURL(u), 5000); };
$("#fecha-qr").onclick = () => $("#d-qr").close();
$("#nova").onclick = () => editar(null);
for (const b of document.querySelectorAll(".voltar")) b.onclick = () => { msg(); ver("lista"); };
for (const b of document.querySelectorAll(".sair")) b.onclick = () => tentar(async () => { await d.sair(); await abrir(); });
$("#sair").hidden = d.demo;
$("#b-textos").onclick = () => tentar(async () => {
  const c = await d.lerConfigPainel(), f = $("#f-textos"); for (const k of Object.keys(c)) f.elements[k].value = c[k]; ver("textos");
});
$("#f-textos").addEventListener("submit", (e) => {
  e.preventDefault();
  tentar(async () => {
    await d.salvarConfig(Object.fromEntries(Object.keys(d.TEXTOS_PADRAO).map((k) => [k, e.target.elements[k].value.trim()])));
    ver("lista"); msg("Textos salvos.");
  }, e.submitter);
});
$("#f-login").addEventListener("submit", (e) => {
  e.preventDefault(); const f = e.target;
  tentar(async () => { await d.entrar(f.elements.email.value.trim(), f.elements.senha.value); f.reset(); await abrir(); }, e.submitter);
});
tentar(abrir);
