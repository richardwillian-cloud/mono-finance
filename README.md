# MONO Finance

Aplicação web de gerenciamento financeiro pessoal: receitas, despesas, orçamentos, recorrências e relatórios, com login e dados isolados por usuário.

**Stack:** React 19 · Vite · TypeScript · Tailwind CSS 4 · React Router · Zustand · React Hook Form + Zod · Recharts · Lucide · Supabase (Auth + Postgres + RLS).

> O app **precisa de um projeto Supabase** para funcionar (login e banco de dados). Sem as variáveis de ambiente, ele mostra uma tela de configuração em vez de fingir que funciona.

---

## 1. Configuração (≈ 5 minutos)

### 1.1 Criar o projeto no Supabase
1. Crie um projeto gratuito em <https://supabase.com>.
2. Abra **SQL Editor → New query**, cole **todo** o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**.
   Isso cria as tabelas, as regras de integridade, as políticas **RLS**, o gatilho que cria o perfil + categorias padrão a cada novo usuário e a função de exclusão de conta. O arquivo pode ser executado mais de uma vez sem problemas.

### 1.2 Variáveis de ambiente
Copie `.env.example` para `.env` e preencha com **Project Settings → API**:

| Variável | O que é |
| --- | --- |
| `VITE_SUPABASE_URL` | URL do projeto (`https://xxxx.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Chave **pública** (`anon` / `publishable`) |

> ⚠️ Use **somente** a chave pública. Nunca coloque a `service_role`/`secret` no frontend. A segurança dos dados vem das políticas RLS do banco, não do sigilo da chave pública.

### 1.3 Autenticação (Supabase → Authentication)
- **URL Configuration → Site URL:** a URL do seu site (em desenvolvimento: `http://localhost:5173`).
- **Redirect URLs:** adicione `http://localhost:5173/**` e a URL de produção com `/**`. O link de "recuperar senha" abre `/redefinir-senha`.
- **Providers → Email → "Confirm email":** ligado (recomendado) ou desligado. Ligado, o cadastro mostra "Confirme seu e-mail"; desligado, a pessoa entra direto na configuração inicial.
- O e-mail padrão do Supabase tem limite de envios; para produção configure um SMTP próprio.

### 1.4 Rodar
```bash
npm install
npm run dev        # http://localhost:5173
```

## 2. Scripts

| Comando | Faz |
| --- | --- |
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | checa tipos e gera `dist/` |
| `npm run preview` | serve o build localmente |
| `npm run typecheck` | só a checagem de tipos |
| `npm test` | testes das regras financeiras (saldo, pendências, períodos, recorrência, orçamentos, CSV) |
| `npm run test:db` | executa `schema.sql` num PostgreSQL real (WASM) e testa RLS, constraints, gatilhos e exclusão de conta |

## 3. Deploy
É um site estático (`dist/`). Defina as duas variáveis `VITE_*` no painel da hospedagem e use o comando `npm run build`.
- **Vercel:** `vercel.json` já traz o fallback de rotas (SPA) e cabeçalhos de segurança.
- **Netlify / Cloudflare Pages:** `public/_redirects` já traz o fallback de rotas.
- Lembre de incluir a URL final em **Redirect URLs** (item 1.3).

## 4. Regras financeiras
- Valores em **centavos inteiros** (`bigint` no banco, `number` inteiro no app). Nunca ponto flutuante.
- **Saldo atual = saldo inicial + receitas concluídas − despesas concluídas**, sobre todo o histórico (não depende do filtro de período).
- Transações **pendentes** nunca entram em saldo, receitas, despesas, resultado nem no gasto dos orçamentos; aparecem separadas como "a pagar / a receber".
- Variação "vs. período anterior": mês → mês anterior, semana → semana anterior, etc.; período personalizado → intervalo anterior de mesma duração.
- **Recorrências:** ao abrir o app (e ao criar/editar uma regra) são gerados os lançamentos vencidos. A restrição `UNIQUE (recurring_id, date)` no banco impede duplicidade, mesmo com duas abas abertas. Dia 31 em meses curtos usa o último dia do mês. Excluir a regra mantém os lançamentos já gerados.
- Orçamentos: limite mensal por categoria de despesa + meta geral opcional; alerta amarelo a partir da porcentagem configurada (padrão 80%).

## 5. Segurança
- RLS ativo em todas as tabelas: cada usuário só lê/altera as próprias linhas; `anon` não acessa nada.
- `user_id` vem do `auth.uid()` do servidor; chaves estrangeiras compostas `(categoria, usuário)` impedem usar categoria de outra conta.
- Validação nos dois lados: Zod no frontend e `CHECK`/`UNIQUE`/gatilhos no banco (valor entre 1 e 999.999.999,99; tipo da categoria deve bater com o da movimentação; etc.).
- Exclusão de conta via função `security definer` que só apaga o próprio usuário (cascata em todos os dados).
- Exportação CSV protegida contra injeção de fórmulas em planilhas.
- Só a chave pública do Supabase é usada no cliente.

## 6. Estrutura
```
src/
  components/   ui/ (botões, campos, modais…), charts/, dashboard/, transactions/, categories/, recurring/
  layout/       AppLayout (sidebar + mobile), AuthLayout, guards (rotas protegidas)
  pages/        Login, Register, Onboarding, Dashboard, Transactions, TypeModule (Receitas/Despesas), Budgets, Reports, Settings…
  hooks/        useFinance (números do dashboard), useTransactionActions
  stores/       Zustand: auth, data, period, editor, ui (toasts/confirmações)
  services/     acesso ao Supabase (um arquivo por domínio) + tradução de erros
  schemas/      validações Zod
  types/        tipos TypeScript
  utils/        regras financeiras puras (finance, period, recurrence, money, date, export, pdf)
  data/         constantes (categorias padrão, formas de pagamento…)
  assets/
supabase/
  schema.sql    tabelas, RLS, gatilhos, funções
  tests/        teste do banco
```
O PDF (`jspdf`) e os gráficos (`recharts`) são carregados sob demanda; as páginas usam lazy loading.

## 7. Limitações conhecidas
- **Moeda:** trocar a moeda altera símbolo/formatação, **não converte** valores já cadastrados (o app avisa isso). Todas as contas usam uma única moeda.
- Não há integração bancária/Open Finance nem importação de extratos.
- Transferências entre contas e múltiplas carteiras não fazem parte do escopo.
- A interface é somente em português do Brasil.
