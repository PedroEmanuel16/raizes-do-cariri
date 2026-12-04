"""Guarda uma cópia das obras publicadas e das fotos. Usa só a chave pública."""
import datetime, json, pathlib, re, urllib.request

raiz = pathlib.Path(__file__).resolve().parent.parent
cfg = (raiz / "js/config.js").read_text()
def valor(n): return re.search(rf'{n} = "([^"]*)"', cfg).group(1).rstrip("/")
url, chave = valor("SUPABASE_URL"), valor("SUPABASE_CHAVE")
if not url or not chave:
    raise SystemExit("Supabase ainda não configurado: nada a copiar.")

def ler(caminho):
    q = urllib.request.Request(f"{url}/rest/v1/{caminho}", headers={"apikey": chave})
    with urllib.request.urlopen(q, timeout=40) as r: return json.load(r)

obras = ler("obras?select=*&publicada=eq.true&order=titulo")
config = (ler("configuracoes?select=dados&id=eq.1") or [{}])[0].get("dados", {})
pasta = raiz / "dados/fotos"; pasta.mkdir(exist_ok=True)
prefixo, usadas, falhas = f"{url}/storage/v1/object/public/fotos/", set(), 0
for o in obras:
    if not o["foto"].startswith(prefixo): continue
    nome = o["foto"][len(prefixo):]
    if not re.fullmatch(r"[a-z0-9-]+\.jpg", nome): continue
    usadas.add(nome)
    try:
        if not (pasta / nome).exists():
            with urllib.request.urlopen(o["foto"], timeout=40) as r: (pasta / nome).write_bytes(r.read())
        o["foto"] = f"dados/fotos/{nome}"
    except OSError as e:
        falhas += 1; print(f"::warning::Foto {nome} não copiada: {e}")
for f in pasta.glob("*.jpg"):
    if f.name not in usadas: f.unlink()
(raiz / "dados/copia.json").write_text(json.dumps({"obras": obras, "config": config}, ensure_ascii=False, indent=1) + "\n")
# Muda uma vez por semana: mantém a tarefa agendada ativa no GitHub.
a, s, _ = datetime.date.today().isocalendar()
(raiz / "dados/semana.txt").write_text(f"{a}-{s:02}\n")
print(f"{len(obras)} obras copiadas, {falhas} foto(s) com falha.")
