# Raízes do Cariri

Tour por QR Code para o Centro Mestre Noza: página inicial, página de cada obra, painel da equipe e plaquetas para impressão.

## Ver agora, sem criar contas

```
python3 -m http.server 8000 --bind 127.0.0.1
```

Abra <http://localhost:8000>. Abrir o arquivo com dois cliques não funciona. Sem as chaves do Supabase, o site usa exemplos e grava só no navegador.

## Colocar no ar, de graça

### 1. Banco (Supabase)
1. Crie uma conta em <https://supabase.com> e um projeto no plano Free. Guarde a senha do banco. Se houver a opção, escolha a região São Paulo.
2. Em **SQL Editor**, cole `supabase/schema.sql` e clique em **Run**. O resultado deve ser "Success".
3. Se quiser os exemplos, faça o mesmo com `supabase/exemplos.sql`.
4. Em **Authentication**, nas opções de cadastro/login, desligue **Allow new users to sign up**.
5. Em **Authentication > Users**, use **Add user**. Informe e-mail e senha e marque **Auto Confirm User**.
6. No **SQL Editor**, libere essa pessoa (troque o e-mail):
   ```sql
   insert into public.admins select id from auth.users where email = 'pessoa@exemplo.com';
   ```
   Repita os passos 5 e 6 para cada pessoa da equipe.

### 2. Configuração
Nas configurações do projeto Supabase, copie a URL e a chave **publishable** (ou **anon**). Preencha `js/config.js`:
- `SUPABASE_URL` e `SUPABASE_CHAVE`;
- `ENDERECO_SITE`, por exemplo `https://seuusuario.github.io/raizes-do-cariri`.

**Nunca** coloque a chave `service_role`/`secret` nem a senha do banco no projeto.

### 3. Site (GitHub Pages)
1. Crie um repositório **público** e vazio chamado `raizes-do-cariri`.
2. Nele, em **Settings > Pages > Source**, escolha **GitHub Actions**.
3. Nesta pasta:
   ```
   git init -b main
   git add .
   git commit -m "Raízes do Cariri"
   git remote add origin https://github.com/SEUUSUARIO/raizes-do-cariri.git
   git push -u origin main
   ```
4. Em **Actions**, espere a publicação terminar.

### 4. Antes de imprimir
- Abra o site pelo celular, usando os dados móveis.
- Entre no painel, cadastre uma obra com foto e publique.
- Imprima **uma** plaqueta e teste em dois celulares, no local.
- Depois de imprimir, **não mude** o nome da conta nem do repositório: os QR Codes parariam de funcionar.

## Cuidados
- **Pausa do Supabase:** o plano grátis pode pausar projetos sem uso. A tarefa diária consulta o banco para ajudar a evitar isso, mas não é garantia. Se pausar, reative em supabase.com. Enquanto isso, o site mostra a última cópia e o painel não funciona.
- **Tarefa parada:** em **Actions > Publicar site e copiar dados**, clique em **Enable workflow** e **Run workflow**.
- **Cópia pública:** obras publicadas e fotos também ficam no histórico do repositório. Ocultar ou apagar no painel não limpa esse histórico. Com o banco fora do ar, uma obra recém-oculta pode aparecer até a próxima cópia.
- **Direitos:** peça autorização dos artesãos para publicar nomes, fotos e histórias.

Bibliotecas: supabase-js 2.120.0 e qrcode-generator 1.4.4 (MIT). Fontes: Bevan (OFL) e Atkinson Hyperlegible.
