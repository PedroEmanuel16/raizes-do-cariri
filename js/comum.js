import { demo } from "./dados.js";
export const $ = (s, r = document) => r.querySelector(s);
// Cria elemento. Texto entra sempre como texto, nunca como HTML.
export function el(tag, props = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, "");
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...filhos.filter((f) => f != null && f !== false));
  return e;
}
export function fotoSegura(f) {
  return /^(https:\/\/|data:image\/jpeg;|img\/|dados\/fotos\/)/.test(f || "") ? f : "img/mandacaru.svg";
}
export function paragrafos(t) {
  return (t || "").split(/\n+/).map((s) => s.trim()).filter(Boolean).map((s) => el("p", {}, s));
}
export function svgQR(texto) {
  const q = window.qrcode(0, "M"); q.addData(texto, "Byte"); q.make();
  return { q, svg: q.createSvgTag({ cellSize: 8, margin: 32, scalable: true }) };
}
if (demo) document.body.prepend(el("p", { class: "aviso-demo" }, "Modo demonstração: as mudanças ficam só neste navegador."));
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
