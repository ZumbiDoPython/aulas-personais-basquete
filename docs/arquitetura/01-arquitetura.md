# 01 — Visão e arquitetura

Personal Flex Basquete digitaliza a contratação de aulas particulares: catálogo, pagamento manual via Pix, carteira de créditos por compra e solicitação de horário. O professor confirma pagamento e agenda. O aluno não vê a agenda completa e não movimenta crédito por conta própria.

A versão 1 atende um professor. O banco já separa o professor das compras, carteiras e aulas, para que outro professor possa entrar sem redesenhar o núcleo.

## Escopo fechado pela especificação

Entra na v1:

- Landing comercial e catálogo com preço vindo do banco.
- Cadastro, login, recuperação de senha, perfil e papéis `ADMIN` e `STUDENT`.
- Compra pendente, dados Pix configuráveis, comprovante opcional e confirmação manual.
- Uma carteira por compra, com extrato de movimentações.
- Participantes sem conta, reutilizáveis pelo titular.
- Modalidades individual, dupla e trio. Um crédito equivale a uma sessão, não a uma pessoa.
- Solicitação de horário, confirmação, recusa, sugestão, cancelamento, falta e aula realizada.
- Painel do professor: dashboard, pagamentos, alunos, pacotes, agenda, disponibilidade e configurações.
- Avisos dentro da plataforma.
- PWA instalável, sem modo offline de escrita.

Fica fora da v1, com ponto de extensão explícito:

- Gateway de pagamento, API bancária e conciliação automática.
- Envio por WhatsApp. O aviso nasce na mesma transação da operação; um canal externo pode ser acrescentado depois, sem mudar o fato gerador.
- Vários professores operando ao mesmo tempo. Há `coach_id`, mas só um professor é semeado.
- Reembolso de compra já confirmada e ajuste manual de saldo pela interface.
- Conta para o participante ou carteira própria de dependente.
- Aplicativo nativo.

## Stack da fundação

Versões estáveis na data deste plano (1º de dezembro de 2026):

| Peça | Escolha |
| --- | --- |
| Aplicação | Next.js 16.4.x, App Router, TypeScript estrito |
| UI | React 19, Tailwind CSS 4, shadcn/ui (estilo New York), Lucide |
| Node | 20.9 ou superior, exigido pelo Next.js 16 |
| Dados e auth | Supabase: PostgreSQL, Auth, Storage, RLS |
| Acesso privilegiado | Funções SQL `SECURITY DEFINER`. O app Next.js não recebe a service role |
| Hospedagem | Vercel, ou qualquer hospedagem compatível com Next.js |
| Testes | Vitest para regras puras de data e dinheiro; testes SQL para ledger, RLS e concorrência |

Não entra biblioteca de calendário, de formulário pesado, de estado global nem de i18n. A interface é só em português brasileiro. Datas usam `Intl` com `America/Sao_Paulo`. Dinheiro é inteiro em centavos e formatado como real.

## Camadas

```text
Browser
  Server Components e, só onde há interação, Client Components
        |
        v
src/lib/actions        autentica, valida entrada, chama RPC, traduz erro
src/lib/queries        leituras pelo cliente Supabase do usuário (RLS)
src/lib/domain         regras puras: data, dinheiro, rótulos, códigos de erro
        |
        v
PostgreSQL RPC         transação, trava de linha, integridade, auditoria, aviso
        |
        v
Tabelas com RLS        leitura limitada; tabelas financeiras sem escrita direta
```

Server Component é o padrão. Client Component fica restrito a formulário, upload, calendário interativo, menu e estado de leitura de aviso.

A regra que mexe em pagamento, crédito ou agendamento não mora na tela. A tela chama uma Server Action ou um Route Handler. Esse código só faz três coisas: identifica o usuário, valida o formato da entrada e executa uma função SQL. A função recusa a operação se o papel, o saldo, a validade ou o horário não permitirem.

Leitura segue o contrário. Dashboard, listas e detalhe consultam o banco com o JWT do usuário. A RLS é a fronteira. Não há camada intermediária que use credencial de administrador para “facilitar” a leitura.

## Fluxo de uma operação crítica

```mermaid
sequenceDiagram
  participant Aluno
  participant Action as Server Action
  participant RPC as Funcao SQL
  participant DB as PostgreSQL

  Aluno->>Action: confirma ou solicita
  Action->>Action: sessao e formato
  Action->>RPC: chamada com o JWT do usuario
  RPC->>DB: trava a linha e revalida
  alt regra violada
    RPC-->>Action: erro de dominio
    Action-->>Aluno: mensagem em portugues
  else ok
    RPC->>DB: grava estado, ledger, auditoria e aviso
    RPC-->>Action: identificador
    Action-->>Aluno: tela atualizada
  end
```

Upload de comprovante é a exceção de transporte. O arquivo passa por um Route Handler porque o limite padrão de body das Server Actions é menor que 5 MB. O handler valida tamanho, extensão e MIME, grava no bucket privado com o JWT do aluno e só então a função `report_payment` muda o status. O arquivo sozinho não confirma pagamento.

## Onde cada conceito mora

| Conceito | Dono |
| --- | --- |
| Preço, créditos, modalidade, meses de validade | Linha do pacote. A compra guarda uma cópia |
| Chave Pix, antecedência, prazo de cancelamento, folga entre aulas, aviso de vencimento | `business_settings` do professor |
| Duração da sessão | `business_settings.session_duration_minutes`. Padrão 60. A aula guarda uma cópia |
| Saldo | Colunas da carteira, sempre iguais à soma do extrato |
| Histórico que não pode ser reescrito | `credit_transactions` e `audit_logs` |
| Nome de quem treinou | Cópia em `booking_participants`. O cadastro salvo pode mudar sem alterar a aula passada |
| Relógio do negócio | Instante em `timestamptz`. Dia comercial em data de `America/Sao_Paulo` |

Não existe saldo solto no perfil do aluno. Três compras geram três carteiras, cada uma com total, disponível, reservado, consumido, expirado e validade próprios.

## Multi-professor

`coaches` liga um perfil a um professor. Pacote, configuração, disponibilidade, bloqueio, compra, carteira e aula apontam para `coach_id`.

Na v1 existe um professor, que também é o único `ADMIN`. O papel administrativo e o vínculo de professor são registros diferentes. Assim, no futuro, um administrador pode não ser professor, e um professor pode não administrar a plataforma inteira. Essa segunda parte não será construída agora: não há tela de convite nem permissão por professor além do próprio `coach_id`.

O catálogo público mostra apenas pacotes ativos do professor ativo. A chave Pix não fica nessa leitura pública. Ela só é lida por usuário autenticado, na tela de pagamento.

## Identidade visual

A interface usa fundo escuro, texto claro e laranja como única cor de ação. Cards com raio em torno de 16 px, tipo sem serifa moderna (Geist, via `next/font`) e ícones Lucide pequenos. A landing e a área logada compartilham os mesmos tokens.

O tema escuro é o tema do produto, não uma preferência opcional da v1. O layout é desenhado primeiro para a largura de um celular: a área do aluno usa navegação inferior; o painel do professor usa lista e detalhe empilhados, com colunas só a partir do tablet.

Tokens previstos para a Fase 2, em OKLCH, alinhados ao shadcn:

- Superfície principal escura, superfície de card um degrau acima, texto quase branco.
- `--primary` laranja. Não usar laranja em texto longo.
- Raio de card maior que o raio padrão de input.

Nada disso será implementado antes da validação deste plano.

## PWA

`manifest` e ícones permitem instalar o site na tela inicial. Não há service worker de fila offline. Pagamento, crédito e agenda exigem rede. Cache offline de mutação criaria confirmação falsa.

## Variáveis de ambiente

| Variável | Onde | Uso |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | público | URL do projeto |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | público | Chave anon. Protegida pela RLS |
| `NEXT_PUBLIC_SITE_URL` | público | Callback de auth e links de e-mail |

`SUPABASE_SERVICE_ROLE_KEY` não entra no projeto Next.js, nem em variável de servidor da Vercel. Migrations e o script de promoção do primeiro administrador rodam pelo Supabase CLI, na máquina de quem opera o banco.

O arquivo de exemplo dessas três variáveis será criado na Fase 2, junto com o app. Segredos de Pix, banco e SMTP não ficam em variável de ambiente: Pix e regras comerciais ficam em `business_settings`. O e-mail de autenticação usa o envio padrão do Supabase até o volume justificar SMTP próprio.

## Bootstrap do primeiro administrador

O cadastro público sempre cria `STUDENT`. Não há tela para alguém se promover.

1. A pessoa que será professora cria a conta pelo fluxo normal.
2. Um script SQL local, executado com o CLI, insere o papel `ADMIN` para aquele e-mail, cria a linha em `coaches` e a linha vazia em `business_settings`.
3. No painel, o administrador preenche Pix, bio, disponibilidade e confere os três pacotes semeados.
4. Enquanto a chave Pix estiver vazia, a função de compra responde `PFB_PIX_NOT_CONFIGURED`. O catálogo pode aparecer; a contratação não conclui.

## Decisões de arquitetura já fechadas

Estas decisões seguem o texto da especificação. Não estão na lista de validação.

| ID | Decisão |
| --- | --- |
| ADR-001 | O app não usa service role. Quem ultrapassa a RLS é função SQL executada ainda com o JWT do usuário, depois de checar papel e titularidade |
| ADR-002 | Pagamento, crédito e mudança de status de aula só ocorrem dentro de função SQL, em uma transação |
| ADR-003 | Preço em `price_cents`. Proibido `float` e `numeric` solto na interface |
| ADR-004 | A compra copia nome, modalidade, preço, créditos e meses de validade. Editar o catálogo não altera compra nem carteira já criada. A duração da aula é outra configuração: vale 60 minutos até o administrador mudar, e cada pedido copia o valor daquele instante |
| ADR-005 | Uma compra confirmada gera exatamente uma carteira. Compras novas não renovam carteiras antigas |
| ADR-006 | Um crédito debita uma sessão inteira. Dupla e trio não multiplicam o débito pelo número de pessoas |
| ADR-007 | Instantâneos em UTC (`timestamptz`). Dia de validade, antecedência exibida e “horário de Brasília” em `America/Sao_Paulo`. O fuso do celular não muda o relógio da plataforma |
| ADR-008 | O status comercial tem uma casa só: `payments.status`. A compra é o pedido imutável. A carteira só nasce na confirmação |
| ADR-009 | `coach_id` desde a primeira migration, com um professor semeado |
| ADR-010 | Aviso transacional é inserido na mesma transação da operação. “Aula próxima” e “pacote perto do vencimento” são calculados na leitura, sem job pago e sem `pg_cron` na v1 |
| ADR-011 | Comprovante em bucket privado `payment-receipts`. Leitura por URL assinada de curta duração, gerada na hora da abertura |
| ADR-012 | Grade de agenda própria, diária, semanal e mensal. Sem biblioteca de calendário |
| ADR-013 | Participante não autentica e não tem carteira. O titular informa nome, telefone opcional e observação. O nome usado na aula fica copiado no agendamento |
| ADR-014 | O comprador não entra automaticamente na lista de participantes. Se ele for treinar, o nome dele é informado como qualquer outro |

## Erros

Funções levantam códigos estáveis, com prefixo `PFB_`. A Server Action traduz para uma frase curta em português. Detalhe de SQL, nome de constraint e stack não chegam ao navegador. Falha de concorrência na agenda vira “esse horário acabou de ser confirmado para outra aula”.

Códigos previstos:

| Código | Situação |
| --- | --- |
| `PFB_UNAUTHENTICATED` | Sem sessão |
| `PFB_FORBIDDEN` | Papel ou titularidade inválidos |
| `PFB_PIX_NOT_CONFIGURED` | Chave Pix vazia |
| `PFB_PACKAGE_INACTIVE` | Pacote desligado ou inexistente |
| `PFB_PURCHASE_STATE` | Transição de pagamento ilegal |
| `PFB_RECEIPT_LOCKED` | Troca de comprovante durante a análise |
| `PFB_RECEIPT_INVALID` | Tipo ou tamanho recusado |
| `PFB_INSUFFICIENT_CREDITS` | Sem crédito disponível na confirmação |
| `PFB_WALLET_EXPIRED` | Carteira fora da validade |
| `PFB_MODALITY_MISMATCH` | Carteira e modalidade divergem |
| `PFB_PARTICIPANT_COUNT` | Quantidade de pessoas diferente da modalidade |
| `PFB_LEAD_TIME` | Pedido com menos de 24 h, ou o valor configurado |
| `PFB_SLOT_CONFLICT` | Aula confirmada sobreposta |
| `PFB_SLOT_BLOCKED` | Bloqueio, férias ou indisponibilidade |
| `PFB_BOOKING_STATE` | Transição de agenda ilegal |
| `PFB_ALREADY_SETTLED` | Crédito desta aula já liquidado |

## Observabilidade mínima

`audit_logs` guarda ator, ação, entidade, instante e um JSON curto. Não substitui o extrato de créditos. O extrato é a contabilidade; o log é a trilha de quem decidiu.

Não há serviço externo de erro na v1. Falhas de Server Action são logadas no servidor da hospedagem, sem dados do comprovante e sem a chave Pix.
