import { listarPublicas, lerConfig } from "./dados.js";
import { $, el, fotoSegura, paragrafos } from "./comum.js";
const limpa = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
let obras = [];
function mostrar() {
  const b = limpa($("#busca").value.trim());
  const v = obras.filter((o) => limpa(`${o.titulo} ${o.artesao}`).includes(b));
  $("#lista").replaceChildren(...v.map((o) => el("li", {}, el("a", { class: "folheto", href: `obra.html?c=${encodeURIComponent(o.codigo)}` },
    el("small", {}, o.artesao || "Artesão não informado"), el("h3", {}, o.titulo),
    el("img", { src: fotoSegura(o.foto), alt: "", loading: "lazy" })))));
  $("#estado").textContent = v.length ? "" : obras.length ? "Nenhuma obra encontrada. Tente outra palavra." : "As obras ainda estão sendo cadastradas. Volte em breve.";
}
$("#busca").addEventListener("input", mostrar);
listarPublicas().then((l) => { obras = l; mostrar(); }).catch(() => { $("#estado").textContent = "Não foi possível carregar as obras. Verifique a internet e abra a página de novo."; });
lerConfig().then((c) => {
  for (const k of ["historia", "artesanato", "guia"]) $(`#t-${k}`).append(...paragrafos(c[k]));
  for (const [t, k] of [["Endereço", "endereco"], ["Horário", "horario"]])
    $("#visita").append(el("div", {}, el("dt", {}, t), el("dd", {}, c[k] || "Ainda não informado")));
  const z = c.whatsapp.replace(/\D/g, ""), i = c.instagram.replace(/^@/, "");
  const itens = [];
  if (z) itens.push(["Chamar no WhatsApp", `https://wa.me/${z.length <= 11 ? "55" + z : z}`]);
  if (i) itens.push(["Instagram", `https://www.instagram.com/${encodeURIComponent(i)}/`]);
  if (c.email) itens.push(["Enviar e-mail", `mailto:${c.email}`]);
  $("#contatos").append(...(itens.length ? itens.map(([t, h]) => el("a", { class: "botao", href: h, rel: "noopener" }, t)) : [el("p", {}, "Os contatos ainda não foram informados.")]));
});
