// Único arquivo que lê e grava dados.
import { SUPABASE_URL, SUPABASE_CHAVE, ENDERECO_SITE } from "./config.js";

export const demo = !SUPABASE_URL || !SUPABASE_CHAVE;
const base = SUPABASE_URL.replace(/\/+$/, "");
const CHAVE_LOCAL = "raizes-demo-v1";

export const TEXTOS_PADRAO = {
  historia: "O Centro Mestre Noza é a principal vitrine e associação de artesãos de Juazeiro do Norte, no Ceará. Este tour aproxima você das obras e das pessoas que as fazem.",
  artesanato: "Cada peça guarda o gesto de quem a criou. Aqui você encontra o nome do artesão, o material e a história por trás da obra.",
  guia: "Procure as plaquetas com QR Code perto das obras. Aponte a câmera do celular e toque no endereço que aparecer. Dentro da página, você pode ler a história ou ouvir o texto.",
  endereco: "", horario: "", whatsapp: "", email: "", instagram: "",
};

export function enderecoSite() { return ENDERECO_SITE.replace(/\/+$/, ""); }
export function enderecoPronto() { return /^https:\/\/(?!localhost|127\.)[^\s"]+\.[^\s"]+$/.test(enderecoSite()); }
export function linkObra(codigo) {
  const b = enderecoSite() || location.href.replace(/[^/]*$/, "").replace(/\/$/, "");
  return `${b}/obra.html?c=${encodeURIComponent(codigo)}`;
}
export function novoCodigo() {
  const letras = "abcdefghjkmnpqrstuvwxyz23456789";
  return [...crypto.getRandomValues(new Uint8Array(8))].map((n) => letras[n % letras.length]).join("");
}

// ---------- leitura pública ----------
async function rest(caminho) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 8000);
  try {
    // Sem Authorization: o service worker só guarda respostas públicas.
    const r = await fetch(`${base}/rest/v1/${caminho}`, { headers: { apikey: SUPABASE_CHAVE }, signal: c.signal });
    if (!r.ok) throw new Error(`Banco respondeu ${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
}
async function copia() {
  const r = await fetch("dados/copia.json");
  if (!r.ok) throw new Error("Cópia indisponível");
  const j = await r.json();
  if (!Array.isArray(j.obras)) throw new Error("Cópia ainda não criada");
  return j;
}
async function lerDemo() {
  try { const s = JSON.parse(localStorage.getItem(CHAVE_LOCAL)); if (s) return s; } catch { /* usa exemplos */ }
  return { obras: await (await fetch("dados/exemplos.json")).json(), config: {} };
}
function gravarDemo(d) {
  try { localStorage.setItem(CHAVE_LOCAL, JSON.stringify(d)); }
  catch { throw new Error("O navegador está sem espaço para a demonstração. Use uma foto menor ou apague obras."); }
}
export async function listarPublicas() {
  if (demo) return (await lerDemo()).obras.filter((o) => o.publicada);
  try { return await rest("obras?select=*&publicada=eq.true&order=titulo"); }
  catch { return (await copia()).obras; }
}
export async function obterObra(codigo) {
  if (demo) return (await lerDemo()).obras.find((o) => o.codigo === codigo && o.publicada) ?? null;
  try { return (await rest(`obras?select=*&publicada=eq.true&codigo=eq.${encodeURIComponent(codigo)}`))[0] ?? null; }
  catch { return (await copia()).obras.find((o) => o.codigo === codigo) ?? null; }
}
export async function lerConfig() {
  let c = {};
  try {
    if (demo) c = (await lerDemo()).config;
    else c = (await rest("configuracoes?select=dados&id=eq.1"))[0]?.dados ?? {};
  } catch { try { c = (await copia()).config ?? {}; } catch { /* usa padrão */ } }
  return juntar(c);
}
function juntar(c) {
  const r = { ...TEXTOS_PADRAO };
  for (const k of Object.keys(r)) if (c?.[k]) r[k] = c[k];
  return r;
}

// ---------- painel ----------
let cliente;
function sb() {
  return (cliente ??= window.supabase.createClient(base, SUPABASE_CHAVE));
}
function ok({ data, error }) {
  if (error) throw new Error(traduzir(error));
  return data;
}
function traduzir(e) {
  const m = e.message || "";
  if (/invalid login/i.test(m)) return "E-mail ou senha incorretos.";
  if (/fetch|network/i.test(m)) return "Sem conexão com o banco. Verifique a internet. Se continuar, o projeto no Supabase pode estar pausado.";
  if (/row-level|permission|policy/i.test(m)) return "Esta conta não tem permissão para fazer isso.";
  if (/duplicate/i.test(m)) return "Este código já existe. Tente salvar de novo.";
  return m || "Algo deu errado. Tente de novo.";
}
export async function entrar(email, senha) { ok(await sb().auth.signInWithPassword({ email, password: senha })); }
export async function sair() { if (!demo) await sb().auth.signOut({ scope: "local" }); }
// "fora" | "sem-acesso" | "admin"
export async function acesso() {
  if (demo) return "admin";
  const { session } = ok(await sb().auth.getSession());
  if (!session) return "fora";
  const l = ok(await sb().from("admins").select("user_id").eq("user_id", session.user.id));
  return l.length ? "admin" : "sem-acesso";
}
export async function listarTodas() {
  if (demo) return (await lerDemo()).obras;
  return ok(await sb().from("obras").select("*").order("titulo"));
}
export async function lerConfigPainel() {
  if (demo) return juntar((await lerDemo()).config);
  return juntar(ok(await sb().from("configuracoes").select("dados").eq("id", 1).single()).dados);
}
export async function salvarObra(o) {
  if (demo) {
    const d = await lerDemo();
    const i = d.obras.findIndex((x) => x.id === o.id);
    if (i >= 0) d.obras[i] = { ...d.obras[i], ...o };
    else d.obras.push({ ...o, id: crypto.randomUUID?.() ?? novoCodigo(), codigo: novoCodigo() });
    return gravarDemo(d);
  }
  const { id, codigo, ...campos } = o;
  const l = id
    ? ok(await sb().from("obras").update(campos).eq("id", id).select("id"))
    : ok(await sb().from("obras").insert({ ...campos, codigo: novoCodigo() }).select("id"));
  if (!l.length) throw new Error("Nada foi salvo. A obra pode ter sido apagada ou esta conta não tem permissão.");
}
export async function apagarObra(o) {
  if (demo) { const d = await lerDemo(); d.obras = d.obras.filter((x) => x.id !== o.id); return gravarDemo(d); }
  if (!ok(await sb().from("obras").delete().eq("id", o.id).select("id")).length) throw new Error("A obra não foi apagada.");
  await apagarFoto(o.foto);
}
export async function apagarFoto(url) {
  const nome = url?.startsWith(`${base}/storage/v1/object/public/fotos/`) && url.split("/").pop();
  if (!demo && nome) await sb().storage.from("fotos").remove([nome]); // sobra de foto não atrapalha o site
}
export async function enviarFoto(arquivo) {
  const blob = await reduzir(arquivo, demo ? 900 : 1600);
  if (demo) return await new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = rej; f.readAsDataURL(blob); });
  const nome = `${Date.now()}-${novoCodigo()}.jpg`;
  ok(await sb().storage.from("fotos").upload(nome, blob, { contentType: "image/jpeg", cacheControl: "31536000" }));
  return sb().storage.from("fotos").getPublicUrl(nome).data.publicUrl;
}
async function reduzir(arquivo, max) {
  let img;
  try { img = await createImageBitmap(arquivo); } catch { throw new Error("Não foi possível abrir esta foto. Use JPG, PNG ou WebP."); }
  const f = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(img, 0, 0, c.width, c.height);
  return await new Promise((res, rej) => c.toBlob((b) => b ? res(b) : rej(new Error("Não foi possível preparar a foto.")), "image/jpeg", 0.82));
}
export async function salvarConfig(dados) {
  if (demo) { const d = await lerDemo(); d.config = dados; return gravarDemo(d); }
  if (!ok(await sb().from("configuracoes").update({ dados }).eq("id", 1).select("id")).length) throw new Error("Esta conta não tem permissão para editar os textos.");
}
