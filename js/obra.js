import { obterObra } from "./dados.js";
import { $, el, fotoSegura, paragrafos } from "./comum.js";
const alvo = $("#obra"), codigo = new URLSearchParams(location.search).get("c") || "";
const inicio = () => el("a", { class: "botao claro", href: "index.html#obras" }, "Ver outras obras");
function aviso(t, p, tentar) {
  alvo.replaceChildren(el("h1", {}, t), el("p", {}, p), el("div", { class: "acoes" }, tentar && el("button", { onclick: () => location.reload() }, "Tentar de novo"), inicio()));
}
function botaoOuvir(o) {
  if (!("speechSynthesis" in window)) return null;
  const b = el("button", { type: "button" }, "Ouvir o texto");
  let falando = false;
  const fim = () => { falando = false; b.textContent = "Ouvir o texto"; };
  b.addEventListener("click", () => {
    speechSynthesis.cancel();
    if (falando) return fim();
    // Frases curtas: alguns celulares cortam falas longas.
    const partes = `${o.titulo}. ${o.artesao ? o.artesao + "." : ""} ${o.resumo} ${o.historia}`.match(/[^.!?\n]+[.!?]*/g) ?? [];
    falando = true; b.textContent = "Parar de ouvir";
    partes.forEach((p, i) => {
      const f = new SpeechSynthesisUtterance(p.trim()); f.lang = "pt-BR"; f.rate = 0.95;
      if (i === partes.length - 1) f.onend = fim;
      f.onerror = (e) => { if (!["canceled", "interrupted"].includes(e.error)) { speechSynthesis.cancel(); fim(); } };
      speechSynthesis.speak(f);
    });
  });
  addEventListener("pagehide", () => speechSynthesis.cancel());
  return b;
}
try {
  const o = codigo ? await obterObra(codigo) : null;
  if (!o) aviso("Obra não encontrada", "Ela pode ter sido retirada do tour. Você ainda pode conhecer as outras.");
  else {
    document.title = `${o.titulo} | Raízes do Cariri`;
    const ficha = [["Material", o.material], ["Ano", o.ano], ["Onde fica", o.local]].filter(([, v]) => v);
    alvo.replaceChildren(
      el("img", { class: "retrato", src: fotoSegura(o.foto), alt: `Foto da obra ${o.titulo}` }),
      o.exemplo && el("span", { class: "selo" }, "Obra de exemplo") || "",
      el("h1", {}, o.titulo), el("p", { class: "autor" }, o.artesao ? `Por ${o.artesao}` : ""),
      el("p", { class: "resumo" }, o.resumo), el("div", { class: "acoes" }, botaoOuvir(o)),
      ficha.length ? el("dl", { class: "ficha" }, ...ficha.map(([t, v]) => el("div", {}, el("dt", {}, t), el("dd", {}, v)))) : "",
      ...(o.historia ? [el("h2", {}, "A história"), ...paragrafos(o.historia)] : []),
      el("div", { class: "acoes" }, inicio()));
  }
} catch { aviso("Sem conexão", "Não foi possível abrir esta obra. Verifique a internet do celular.", true); }
