# 05 — Estrutura de diretórios e plano

A Fase 2 cria esta árvore. Nada dela existe ainda, de propósito.

```text
src/app
  (public)/
    page.tsx                      landing
    entrar/page.tsx
    cadastro/page.tsx
    recuperar-senha/page.tsx
    auth/callback/route.ts
  (aluno)/aluno/
    layout.tsx                    nav inferior, sessão, papel STUDENT
    page.tsx                      dashboard
    carteira/page.tsx
    carteira/[walletId]/page.tsx
    compras/page.tsx
    compras/nova/page.tsx
    compras/[purchaseId]/page.tsx
    agenda/page.tsx
    agenda/nova/page.tsx
    agenda/[bookingId]/page.tsx
    participantes/page.tsx
    perfil/page.tsx
    avisos/page.tsx
  (admin)/admin/
    layout.tsx                    exige is_admin()
    page.tsx
    pagamentos/page.tsx
    pagamentos/[paymentId]/page.tsx
    alunos/page.tsx
    alunos/[studentId]/page.tsx
    pacotes/page.tsx
    agenda/page.tsx
    disponibilidade/page.tsx
    configuracoes/page.tsx
  api/comprovantes/route.ts       upload, limite 5 MB
  manifest.ts
  globals.css
src/components
  ui/                             shadcn
  landing/
  aluno/
  admin/
src/lib
  domain/
    dates.ts                      São Paulo, meses, antecedência
    money.ts                      centavos e real
    errors.ts                     PFB_* para frase
    labels.ts                     enums em português
  queries/                        leituras RSC
  actions/                        Server Actions finas
  supabase/
    client.ts
    server.ts
    middleware.ts
src/middleware.ts                 renova sessão e protege /aluno e /admin
supabase/migrations/              SQL versionado, uma mudança por arquivo
supabase/seed.sql                 pacotes, depois do professor existir
docs/arquitetura/                 este plano
```

Rotas em português porque aparecem na barra do celular. Código, tabelas e funções em inglês. Texto visível em português brasileiro.

## Responsabilidade de cada pasta

| Pasta | Pode | Não pode |
| --- | --- | --- |
| `app/` | Compor página, chamar query ou action | Calcular saldo, confirmar pagamento, decidir cancelamento |
| `components/` | Markup, estado de formulário, loading | Importar service role, chamar Postgres com SQL solto |
| `lib/domain` | Função pura, testável sem banco | Importar Supabase |
| `lib/actions` | Validar formato e chamar RPC | Reimplementar a regra se a RPC falhar “só desta vez” |
| `lib/queries` | Select com o JWT do usuário | Update em tabela financeira |
| `supabase/migrations` | Schema, RLS, função, índice | Dado real de Pix ou senha |

O middleware só garante sessão nas áreas fechadas e manda quem não é administrador para fora de `/admin`. O layout do admin chama `is_admin()` de novo. Espelhar o papel dentro de um cookie não é aceito como autorização.

## Fases

Cada fase termina com um critério observável. A seguinte não começa para “adiantar tela” em cima de regra ainda não testada.

### Fase 2 — Fundação

- Projeto Next.js 16 com TypeScript, Tailwind 4 e shadcn.
- Clientes Supabase de browser e de servidor, sem service role.
- Migrations iniciais: tabelas, enums, RLS, funções de perfil e `is_admin()`.
- Trigger de perfil e papel `STUDENT`.
- Script documentado de promoção do primeiro administrador.
- Telas de entrar, cadastrar, recuperar senha, sair e editar nome e telefone.
- Layouts vazios do aluno e do admin, com a identidade visual.
- `.env.example` só com as três variáveis públicas.

Saída: dois usuários locais. O aluno não abre `/admin`. O administrador abre. Um teste SQL prova que um aluno não lê o perfil do outro além do que a policy permite.

### Fase 3 — Área comercial

- Landing com o texto da spec e pacotes do banco.
- Compra pendente, tela Pix, informe de pagamento.
- Upload privado e substituição só antes da análise.
- Fila do professor, confirmar e rejeitar com motivo.
- Confirmação cria a carteira na mesma transação.

Saída: o aluno não consegue marcar `CONFIRMED` por API. Duas confirmações geram uma carteira. Compra recusada não tem carteira. Chave Pix ausente impede a compra.

### Fase 4 — Créditos

- Tela de carteiras separadas e extrato.
- Expiração preguiçosa e cálculo dos seis meses coberto por teste, inclusive fim de mês.
- Alertas de proximidade por leitura.

Saída: a soma das quatro colunas permanece igual ao total em todos os testes de movimento. Chave de idempotência repetida não altera saldo.

### Fase 5 — Agenda

- Participantes salvos e cópia no agendamento.
- Pedido com 24 h, confirmação, recusa, sugestão, aceite, remarcação.
- Cancelamento pela régua de 12 h, falta e aula realizada.
- Bloqueios e conflito no banco.
- Grade dia, semana e mês.

Saída: pendente não muda saldo. Confirmação reserva uma vez. Cancelamento no limite de 12 h devolve; abaixo do limite consome. Segunda liquidação não mexe no saldo. Dois professores virtuais no teste não compartilham conflito de horário — o teste usa dois `coach_id` mesmo com um só professor na interface.

### Fase 6 — Painel completo

- Dashboard com as métricas definidas em `03-regras-e-fluxos.md`.
- Ficha do aluno, CRUD de pacotes, disponibilidade, configurações.
- Avisos transacionais e os dois alertas calculados.
- Manifesto PWA.

Saída: um celular consegue comprar, informar Pix, ser confirmado, pedir aula e cancelar, sem passar pelo desktop. O administrador faz a conferência no celular.

### Fase 7 — Testes e publicação

- Suíte da matriz em `04-seguranca.md`.
- Testes de domínio para meses, 12 h cravadas e 24 h cravadas.
- Revisão de que a service role não está no bundle nem nas variáveis da Vercel.
- Deploy. Cadastro público cria aluno. Promoção do administrador continua fora da interface.

Saída: a suíte SQL roda no banco local e a aplicação publicada aponta para o projeto Supabase de produção, com Pix preenchido só pelo painel.

## Ordem que não será invertida

Pagamento confirmado antes de existir função de carteira não será “simulado” na tela. Agenda não será construída em cima de um número solto de créditos. O painel administrativo de métricas vem depois que os fatos que ele conta já são gravados pelas funções.

## Dependências previstas

Next.js, React, Supabase SSR, Tailwind, shadcn (Radix conforme o CLI instalar), Lucide, e o que o shadcn puxar para `clsx` e `tailwind-merge`. Zod entra na Fase 2 só para validar formato de formulário na borda. Não entra biblioteca de data se `Temporal` ou `Intl` mais uma função SQL cobrirem o calendário. Se a formatação de “adicionar meses” no teste JS precisar de ajuda, a fonte da verdade continua sendo a função SQL, e o teste de domínio compara os exemplos da tabela de fim de mês contra essa função, não contra uma segunda implementação escondida na tela.

## Ambiente local da Fase 2

Supabase CLI e Docker na máquina de desenvolvimento. `supabase start`, `supabase db reset` aplica migrations e o seed. Testes de RLS usam esse banco, não um mock.

Produção: projeto Supabase no plano gratuito enquanto o volume couber, e Vercel no plano gratuito. Comprovante permanece no Storage do próprio Supabase. Nenhum serviço pago é necessário para o fluxo descrito.
