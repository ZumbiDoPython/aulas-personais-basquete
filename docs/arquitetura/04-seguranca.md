# 04 — Segurança

A tela não é fronteira de segurança. Cada tabela privada tem RLS. Cada mudança de pagamento, crédito ou status de aula passa por função SQL que confere de novo o autor, o estado e o saldo. O papel `authenticated` não recebe `insert`, `update` nem `delete` nas tabelas financeiras.

## Credenciais

| Chave | Onde pode estar |
| --- | --- |
| Anon key | Browser. Só abre o que a RLS e as policies de Storage deixam |
| Service role | CLI local de migration e o script único de promoção do administrador. Fora do app, fora da Vercel, fora de `NEXT_PUBLIC_` |
| JWT do usuário | Cookie httpOnly gerenciado por `@supabase/ssr` |

Função `SECURITY DEFINER` fixa `search_path = public` e é `grant execute` para `authenticated`. A primeira linha útil de cada função chama `auth.uid()` e aborta se for nulo. Função de administrador chama `is_admin()` antes de travar linhas.

`is_admin()` é `stable`, `security definer`, e só responde se existe `user_roles.role = 'ADMIN'` para `auth.uid()`.

## RLS por tabela

`enable row level security` em todas. A role `anon` não lê tabela de negócio, com duas exceções de leitura pública via view:

- `packages_public`: pacotes ativos de professor ativo, sem colunas internas.
- `coach_public`: nome, bio, foto, telefone, e-mail e as regras numéricas de antecedência, cancelamento e validade. Sem Pix.

| Tabela | Aluno | Administrador | Escrita pelo cliente |
| --- | --- | --- | --- |
| `profiles` | Lê e atualiza nome e telefone da própria linha | Lê todas | Update próprio, colunas limitadas |
| `user_roles` | Lê os próprios papéis | Lê todos | Nenhuma |
| `coaches` | Lê pela view pública | Lê e atualiza o próprio vínculo | Update só por função de configuração |
| `business_settings` | Lê Pix, porque precisa pagar | Atualiza por função | Nenhuma direta |
| `packages` | Lê ativos pela view | CRUD por função | Nenhuma direta |
| `purchases` | Lê as próprias | Lê todas | Nenhuma |
| `payments` | Lê os das próprias compras | Lê todos | Nenhuma |
| `payment_receipts` | Lê os das próprias compras | Lê todos | Nenhuma. O objeto sobe pelo Storage; a linha nasce na função |
| `package_wallets` | Lê as próprias | Lê todas | Nenhuma |
| `credit_transactions` | Lê as das próprias carteiras | Lê todas | Nenhuma |
| `authorized_participants` | CRUD dos próprios não arquivados. Arquivar é update do próprio `archived_at` | Lê todos, para a ficha do aluno | Insert/update próprio, sem tocar em aula |
| `bookings` | Lê os próprios | Lê as do seu `coach_id` | Nenhuma |
| `booking_participants` | Lê os das próprias aulas | Lê os das aulas do professor | Nenhuma |
| `coach_availability`, `coach_blocked_slots` | Sem acesso à grade operacional | CRUD por função | Nenhuma |
| `notifications` | Lê as próprias. Atualiza só `read_at` da própria linha | O mesmo, nas próprias | Update limitado a `read_at` |
| `audit_logs` | Sem acesso | Lê todos | Nenhuma |

“Por função” significa: a policy de escrita do papel `authenticated` não existe. A função `security definer` grava como dona da tabela e, antes disso, recusa quem não for o ator certo.

Políticas de leitura usam `buyer_id = auth.uid()` ou `owner_id = auth.uid()`, colunas copiadas de propósito para a policy não precisar de um join frágil. A função, mesmo assim, confere a cadeia compra → carteira → aula.

Um aluno não atualiza `payments.status`, não insere em `credit_transactions`, não coloca aula em `CONFIRMED`, `COMPLETED` ou `NO_SHOW`, e não lê comprovante de outro `buyer_id`.

## Storage

Bucket `payment-receipts`, privado, sem política pública.

| Ação | Policy |
| --- | --- |
| Insert | Pasta inicial igual a `auth.uid()` e tamanho dentro do limite do bucket |
| Select | Dono da pasta, ou `is_admin()` |
| Update, delete | Nenhuma para o browser. Substituição é um objeto novo |

A URL assinada é criada na hora em que o dono ou o administrador abre o comprovante, com expiração de 60 segundos. Ela não vai para `payment_receipts`.

O Route Handler recusa MIME fora da lista, extensão que não bate com o MIME, tamanho acima de 5 MB e compra que não está em estado que aceita anexo. A policy do bucket não é a única checagem.

Bucket `coach-media`: leitura pública dos objetos, escrita apenas por função administrativa. A foto não compartilha bucket com comprovante.

## O que cada função pode fazer

| Função | Autor |
| --- | --- |
| `create_purchase` | Aluno autenticado. Compra para si |
| `report_payment` | Titular. A partir de `AWAITING_PAYMENT` ou `REJECTED` |
| `cancel_purchase` | Titular ou administrador, nunca depois de `CONFIRMED` |
| `confirm_payment` | Administrador. Só `PAYMENT_REPORTED` |
| `reject_payment` | Administrador. Motivo obrigatório |
| `create_booking` | Titular da carteira |
| `confirm_booking` | Administrador |
| `reject_booking` | Administrador |
| `propose_schedule_change` | Administrador, a partir de `PENDING` |
| `accept_schedule_change` | Titular, a partir de `RESCHEDULE_REQUESTED` |
| `cancel_booking` | Titular ou administrador, com a régua de crédito do ator |
| `reschedule_confirmed_booking` | Administrador |
| `complete_booking` | Administrador |
| `mark_booking_no_show` | Administrador |
| `save_business_settings` | Administrador |
| `upsert_package` | Administrador |
| `set_package_active` | Administrador |
| `save_availability` | Administrador |
| `create_blocked_slot`, `delete_blocked_slot` | Administrador |

`expire` não é chamada pelo browser. As funções de carteira e de aula a executam por dentro.

Nenhuma função aceita um `user_id` arbitrário para “agir em nome de”. O titular é `auth.uid()`. O administrador atua sobre um `purchase_id` ou `booking_id` que a função localiza sozinha.

## Proteções de concorrência

| Risco | Trava |
| --- | --- |
| Dois cliques em confirmar pagamento | `update ... where status = 'PAYMENT_REPORTED'` mais único de carteira por compra mais `issue:{payment_id}` |
| Dois créditos para a mesma aula | `reserve:{booking_id}` único |
| Devolução e consumo da mesma aula | uma chave `settle:{booking_id}` |
| Saldo negativo | check da carteira e update condicionado a `available_credits >= 1` |
| Duas aulas confirmadas no mesmo horário | `exclusion` GiST. O perdedor recebe `PFB_SLOT_CONFLICT` |
| Confirmar carteira vencida | revalidação com a linha travada |
| Aluno confirmando o próprio Pix | `confirm_payment` exige `is_admin()` e a RLS não deixa update direto |
| Comprovante de terceiro | path com o id do titular e policy de select |

## Privacidade

Os dados servem para executar o contrato de aula: conta, pagamento, créditos e agenda. Participante é cadastrado pelo titular, com nome e telefone opcional, sem conta.

Comprovante pode conter dado bancário de terceiro. Por isso o bucket é privado, a URL é curta e o log de auditoria não copia o arquivo nem a chave Pix.

Não há exclusão de conta na v1. Compra, ledger e aula ficam `on delete restrict`. Quando a exclusão de conta entrar, o desenho já separa o que é histórico financeiro do que é perfil.

## Testes de acesso previstos para a Fase 7

Dois usuários JWT, um aluno e um administrador, mais um terceiro aluno. Cada caso espera recusa do banco, não só da tela.

| Caso | Resultado esperado |
| --- | --- |
| Aluno lê compra, carteira, aula e comprovante de outro aluno | Zero linhas |
| Aluno dá update em `payments.status` para `CONFIRMED` | Falha |
| Aluno insere em `credit_transactions` ou `package_wallets` | Falha |
| Aluno chama `confirm_payment`, `confirm_booking`, `complete_booking`, `mark_booking_no_show` | `PFB_FORBIDDEN` |
| Aluno muda a própria aula para `CONFIRMED` | Falha |
| Anon lê `business_settings` ou `payments` | Zero linhas |
| Anon lê pacote ativo e perfil público | Linhas, sem Pix |
| Administrador confirma duas vezes | Segunda chamada `PFB_PURCHASE_STATE` ou `PFB_ALREADY_SETTLED`, uma carteira só |
| Duas confirmações de aula no mesmo intervalo | Uma commit, a outra `PFB_SLOT_CONFLICT` |
| Cancelamento repetido | Segunda chamada não altera saldo |
| Confirmação com disponível zero ou carteira vencida | `PFB_INSUFFICIENT_CREDITS` ou `PFB_WALLET_EXPIRED` |
| Upload com MIME trocado ou acima de 5 MB | Recusa antes do status mudar |

Os testes de ledger rodam contra o PostgreSQL local do Supabase CLI, em transação, sem mock do saldo.
