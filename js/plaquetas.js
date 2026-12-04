import { listarPublicas, linkObra, enderecoSite, enderecoPronto, demo } from "./dados.js";
import { $, el, svgQR } from "./comum.js";
let obras = [];
const bloqueada = (o) => demo || o.exemplo;
function placa(frase, nome, link, bloq) {
  const c = el("div", { class: "codigo" }); c.innerHTML = svgQR(link).svg;
  return el("article", { class: "placa" + (bloq ? " bloqueada" : "") }, el("p", { class: "frase" + (frase.length > 50 ? " longa" : "") }, frase), c,
    el("p", { class: "nome" }, nome), el("p", { class: "marca-p" }, "Raízes do Cariri | Centro Mestre Noza"));
}
function desenhar() {
  const n = Math.min(50, Math.max(0, Math.floor(+$("#gerais").value || 0)));
  const marcadas = obras.filter((o) => $(`#escolhas input[value="${o.codigo}"]`)?.checked);
  // Bloqueadas ficam em folhas separadas, que nunca são impressas.
  const boas = [], ruins = [];
  for (const o of marcadas) (bloqueada(o) ? ruins : boas).push(placa(o.frase || "Escaneie aqui e conheça esta obra!", o.titulo, linkObra(o.codigo), bloqueada(o)));
  const inicio = enderecoSite() ? enderecoSite() + "/" : new URL("./", location.href).href;
  for (let i = 0; i < n; i++) boas.push(placa($("#frase").value, "Comece o tour aqui", inicio, false));
  if (!enderecoPronto()) for (const p of boas) p.classList.add("bloqueada");
  const folhas = [];
  for (const g of [boas, ruins]) for (let i = 0; i < g.length; i += 4) folhas.push(el("div", { class: "folha" }, ...g.slice(i, i + 4)));
  $("#folhas").replaceChildren(...folhas);
  const podeImprimir = enderecoPronto() && boas.length > 0;
  $("#imprimir").disabled = !podeImprimir;
  $("#total").textContent = `${enderecoPronto() ? boas.length : 0} plaqueta(s) prontas para imprimir.`;
  $("#aviso").textContent = !enderecoPronto() ? "Impressão bloqueada: preencha ENDERECO_SITE em js/config.js com o endereço final do site." :
    ruins.length ? "As obras de exemplo aparecem só na tela e não serão impressas." : "";
}
function marcar(v) { for (const i of document.querySelectorAll("#escolhas input")) i.checked = v; desenhar(); }
$("#todas").onclick = () => marcar(true); $("#nenhuma").onclick = () => marcar(false);
$("#gerais").oninput = $("#frase").oninput = desenhar; $("#escolhas").onchange = desenhar;
$("#imprimir").onclick = () => print();
try {
  obras = await listarPublicas();
  $("#escolhas").replaceChildren(...(obras.length ? obras.map((o) => el("label", { class: "marcar" }, el("input", { type: "checkbox", value: o.codigo, checked: true }), o.titulo, o.exemplo && el("span", { class: "selo" }, "Exemplo"))) : ["Nenhuma obra publicada."]));
} catch { $("#escolhas").textContent = "Não foi possível carregar as obras. Verifique a internet."; }
await document.fonts.ready; desenhar();
