// Testa supabase/schema.sql num PostgreSQL real (WASM) com um stub do schema "auth" do Supabase.
// Rodar: npm run test:db
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'

const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8')
const db = new PGlite()

// ---- stub mínimo do ambiente Supabase ----
await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb default '{}'::jsonb
  );
  create or replace function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema public, auth to anon, authenticated;
  alter default privileges in schema public grant all on tables to authenticated;
  alter default privileges in schema public grant all on sequences to authenticated;
`)

let pass = 0
let fail = 0
const ok = (name, cond, extra = '') => {
  if (cond) pass++
  else fail++
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  ' + extra}`)
}

try {
  await db.exec(schema)
  ok('schema.sql executa sem erro', true)
} catch (e) {
  ok('schema.sql executa sem erro', false, e.message)
  process.exit(1)
}
// roda de novo: precisa ser idempotente
try {
  await db.exec(schema)
  ok('schema.sql é idempotente (2ª execução)', true)
} catch (e) {
  ok('schema.sql é idempotente (2ª execução)', false, e.message)
}

// grants para authenticated nas tabelas criadas pelo schema (o Supabase faz isso por padrão)
await db.exec(`grant all on all tables in schema public to authenticated;
               grant execute on all functions in schema public to authenticated;`)

const asUser = async (uid, fn) => {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','${uid}', false);`)
  try {
    return await fn()
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub','', false);`)
  }
}
const fails = async (fn) => {
  try {
    await fn()
    return null
  } catch (e) {
    return e.message
  }
}

// ---- cria dois usuários (dispara o gatilho) ----
const A = '11111111-1111-1111-1111-111111111111'
const B = '22222222-2222-2222-2222-222222222222'
await db.query(`insert into auth.users (id,email,raw_user_meta_data) values ($1,'a@x.com','{"name":"Ana"}'),($2,'b@x.com','{}')`, [A, B])

const prof = await db.query(`select id,name,currency,onboarded from public.profiles order by name`)
ok('gatilho cria perfil para cada usuário', prof.rows.length === 2)
ok('nome vem do metadata / e-mail', prof.rows.map((r) => r.name).sort().join() === 'Ana,b')
const cats = await db.query(`select count(*)::int n from public.categories where user_id=$1`, [A])
ok('gatilho cria 14 categorias padrão', cats.rows[0].n === 14, String(cats.rows[0].n))

// ---- RLS: isolamento ----
const catA = (await db.query(`select id from public.categories where user_id=$1 and type='expense' limit 1`, [A])).rows[0].id
const catAin = (await db.query(`select id from public.categories where user_id=$1 and type='income' limit 1`, [A])).rows[0].id
const catB = (await db.query(`select id from public.categories where user_id=$1 and type='expense' limit 1`, [B])).rows[0].id

await asUser(A, () =>
  db.query(
    `insert into public.transactions (description,amount_cents,type,category_id,date) values ('Mercado',12345,'expense',$1,'2026-11-10')`,
    [catA],
  ),
)
const seenByB = await asUser(B, () => db.query(`select * from public.transactions`))
ok('RLS: usuário B não enxerga transações de A', seenByB.rows.length === 0)
const catsSeenByB = await asUser(B, () => db.query(`select distinct user_id from public.categories`))
ok('RLS: B só enxerga as próprias categorias', catsSeenByB.rows.length === 1 && catsSeenByB.rows[0].user_id === B)

const upd = await asUser(B, () => db.query(`update public.transactions set description='hack' returning id`))
ok('RLS: B não consegue alterar transações de A', upd.rows.length === 0)
const del = await asUser(B, () => db.query(`delete from public.transactions returning id`))
ok('RLS: B não consegue excluir transações de A', del.rows.length === 0)

const spoof = await asUser(B, () =>
  fails(() =>
    db.query(
      `insert into public.transactions (user_id,description,amount_cents,type,category_id,date) values ($1,'x',100,'expense',$2,'2026-11-10')`,
      [A, catA],
    ),
  ),
)
ok('RLS: B não consegue inserir em nome de A', Boolean(spoof), 'inseriu!')

const crossCat = await asUser(B, () =>
  fails(() =>
    db.query(`insert into public.transactions (description,amount_cents,type,category_id,date) values ('x',100,'expense',$1,'2026-11-10')`, [catA]),
  ),
)
ok('B não pode usar categoria de A (FK composta + RLS)', Boolean(crossCat))

const anonRead = await fails(async () => {
  await db.exec(`set role anon`)
  try {
    await db.query(`select * from public.transactions`)
  } finally {
    await db.exec(`reset role`)
  }
})
ok('anon não lê transações', Boolean(anonRead))

// ---- integridade ----
const zero = await asUser(A, () =>
  fails(() => db.query(`insert into public.transactions (description,amount_cents,type,category_id,date) values ('x',0,'expense',$1,'2026-11-10')`, [catA])),
)
ok('valor zero é recusado', Boolean(zero))
const neg = await asUser(A, () =>
  fails(() => db.query(`insert into public.transactions (description,amount_cents,type,category_id,date) values ('x',-5,'expense',$1,'2026-11-10')`, [catA])),
)
ok('valor negativo é recusado', Boolean(neg))
const huge = await asUser(A, () =>
  fails(() => db.query(`insert into public.transactions (description,amount_cents,type,category_id,date) values ('x',999999999999,'expense',$1,'2026-11-10')`, [catA])),
)
ok('valor acima do limite é recusado', Boolean(huge))
const badStatus = await asUser(A, () =>
  fails(() => db.query(`insert into public.transactions (description,amount_cents,type,category_id,date,status) values ('x',100,'expense',$1,'2026-11-10','paid')`, [catA])),
)
ok('status inválido é recusado', Boolean(badStatus))
const mismatch = await asUser(A, () =>
  fails(() => db.query(`insert into public.transactions (description,amount_cents,type,category_id,date) values ('x',100,'income',$1,'2026-11-10')`, [catA])),
)
ok('receita em categoria de despesa é recusada (trigger)', Boolean(mismatch))
const blank = await asUser(A, () =>
  fails(() => db.query(`insert into public.transactions (description,amount_cents,type,category_id,date) values ('   ',100,'expense',$1,'2026-11-10')`, [catA])),
)
ok('descrição em branco é recusada', Boolean(blank))

// categoria: duplicada (sem diferenciar maiúsculas) e tipo imutável
const dupCat = await asUser(A, () =>
  fails(() => db.query(`insert into public.categories (name,type) values ('  alimentação ','expense')`)),
)
ok('categoria duplicada (case-insensitive) é recusada', Boolean(dupCat))
const typeChange = await asUser(A, () => fails(() => db.query(`update public.categories set type='income' where id=$1`, [catA])))
ok('tipo da categoria não pode mudar', Boolean(typeChange))
const catInUse = await asUser(A, () => fails(() => db.query(`delete from public.categories where id=$1`, [catA])))
ok('categoria em uso não pode ser excluída (RESTRICT)', Boolean(catInUse))

// ---- recorrência sem duplicidade ----
const rule = await asUser(A, () =>
  db.query(
    `insert into public.recurring_rules (description,amount_cents,type,category_id,frequency,start_date) values ('Aluguel',150000,'expense',$1,'monthly','2026-09-05') returning id`,
    [catA],
  ),
)
const rid = rule.rows[0].id
const gen = (date) =>
  db.query(
    `insert into public.transactions (description,amount_cents,type,category_id,date,recurring_id) values ('Aluguel',150000,'expense',$1,$2,$3)
     on conflict (recurring_id,date) do nothing returning id`,
    [catA, date, rid],
  )
const g1 = await asUser(A, () => gen('2026-09-05'))
const g2 = await asUser(A, () => gen('2026-09-05'))
ok('1ª ocorrência é criada', g1.rows.length === 1)
ok('mesma ocorrência não duplica (UNIQUE recurring_id+date)', g2.rows.length === 0)
const manual = await asUser(A, async () => {
  await db.query(`insert into public.transactions (description,amount_cents,type,category_id,date) values ('m',100,'expense',$1,'2026-09-05')`, [catA])
  await db.query(`insert into public.transactions (description,amount_cents,type,category_id,date) values ('m',100,'expense',$1,'2026-09-05')`, [catA])
  return true
})
ok('lançamentos manuais iguais continuam permitidos (recurring_id NULL)', manual === true)

// excluir regra preserva histórico
await asUser(A, () => db.query(`delete from public.recurring_rules where id=$1`, [rid]))
const kept = await db.query(`select count(*)::int n, count(recurring_id)::int linked from public.transactions where description='Aluguel'`)
ok('excluir regra mantém os lançamentos gerados (vínculo vira NULL)', kept.rows[0].n === 1 && kept.rows[0].linked === 0)

// ---- orçamentos ----
await asUser(A, () => db.query(`insert into public.budgets (category_id,limit_cents) values ($1,50000)`, [catA]))
const dupBudget = await asUser(A, () => fails(() => db.query(`insert into public.budgets (category_id,limit_cents) values ($1,1000)`, [catA])))
ok('orçamento duplicado por categoria é recusado', Boolean(dupBudget))
const incBudget = await asUser(A, () => fails(() => db.query(`insert into public.budgets (category_id,limit_cents) values ($1,1000)`, [catAin])))
ok('orçamento só para categoria de despesa', Boolean(incBudget))
const zeroBudget = await asUser(A, () => fails(() => db.query(`update public.budgets set limit_cents=0`)))
ok('limite de orçamento zero é recusado', Boolean(zeroBudget))
const bcrossBudget = await asUser(B, () => fails(() => db.query(`insert into public.budgets (category_id,limit_cents) values ($1,1000)`, [catA])))
ok('B não cria orçamento em categoria de A', Boolean(bcrossBudget))

// ---- perfil ----
const profUpd = await asUser(A, () => db.query(`update public.profiles set name='Ana Souza', initial_balance_cents=-250000, onboarded=true where id=$1 returning *`, [A]))
ok('perfil aceita saldo inicial negativo e onboarded', profUpd.rows[0].initial_balance_cents === '-250000' || profUpd.rows[0].initial_balance_cents === -250000)
const badCur = await asUser(A, () => fails(() => db.query(`update public.profiles set currency='XXX' where id=$1`, [A])))
ok('moeda inválida é recusada', Boolean(badCur))
const badAlert = await asUser(A, () => fails(() => db.query(`update public.profiles set budget_alert_percent=10 where id=$1`, [A])))
ok('alerta fora de 50–100 é recusado', Boolean(badAlert))
const otherProf = await asUser(B, () => db.query(`update public.profiles set name='hack' where id=$1 returning id`, [A]))
ok('B não altera o perfil de A', otherProf.rows.length === 0)

// ---- exclusão de conta ----
const delFn = await asUser(B, () => fails(() => db.query(`select public.delete_my_account()`)))
ok('delete_my_account executa para usuário autenticado', delFn === null, String(delFn))
const bLeft = await db.query(`select (select count(*) from auth.users where id=$1)::int u, (select count(*) from public.profiles where id=$1)::int p, (select count(*) from public.categories where user_id=$1)::int c`, [B])
ok('excluir conta apaga usuário, perfil e categorias em cascata', bLeft.rows[0].u === 0 && bLeft.rows[0].p === 0 && bLeft.rows[0].c === 0, JSON.stringify(bLeft.rows[0]))
const aLeft = await db.query(`select count(*)::int n from public.transactions where user_id=$1`, [A])
ok('dados de A permanecem intactos', aLeft.rows[0].n > 0)
const anonDel = await fails(async () => {
  await db.exec(`set role anon`)
  try {
    await db.query(`select public.delete_my_account()`)
  } finally {
    await db.exec(`reset role`)
  }
})
ok('anon não pode executar delete_my_account', Boolean(anonDel))

console.log(`\n${pass} passaram, ${fail} falharam`)
process.exit(fail ? 1 : 0)
