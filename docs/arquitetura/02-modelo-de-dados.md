# 02 — Modelo de dados

PostgreSQL no Supabase. Identificadores `uuid`. Instantâneos `timestamptz` em UTC. Datas comerciais `date`, sempre interpretadas em `America/Sao_Paulo`. Texto de usuário em `text`. Dinheiro em `integer` centavos. Quantidades em `integer`.

A spec lista 14 tabelas. Este modelo mantém todas e acrescenta três, porque sem elas a spec não fecha:

| Acrescentada | Por quê |
| --- | --- |
| `coaches` | A spec pede professor responsável em cada aula e suporte a mais de um professor |
| `business_settings` | Pix, antecedência, cancelamento, duração e validade padrão não podem ficar no código |
| `notifications` | Avisos da plataforma são requisito da v1 |

## Diagrama entidade-relacionamento

```mermaid
erDiagram
  profiles ||--o{ user_roles : possui
  profiles ||--o| coaches : representa
  coaches ||--|| business_settings : configura
  coaches ||--o{ packages : publica
  profiles ||--o{ purchases : titular
  coaches ||--o{ purchases : recebe
  packages ||--o{ purchases : origem
  purchases ||--|| payments : pagamento
  payments ||--o{ payment_receipts : comprovantes
  purchases ||--o| package_wallets : ativa
  package_wallets ||--o{ credit_transactions : extrato
  package_wallets ||--o{ bookings : financia
  coaches ||--o{ bookings : atende
  bookings ||--o{ booking_participants : pessoas
  profiles ||--o{ authorized_participants : agenda_salva
  authorized_participants |o--o{ booking_participants : origem_opcional
  bookings |o--o{ credit_transactions : liquida
  coaches ||--o{ coach_availability : semana
  coaches ||--o{ coach_blocked_slots : bloqueios
  profiles ||--o{ notifications : avisos
  profiles ||--o{ audit_logs : ator
```

`payments` nasce junto com a compra, sempre. `package_wallets` só nasce quando o pagamento passa a `CONFIRMED`.

## Enumerações

| Tipo | Valores |
| --- | --- |
| `user_role` | `ADMIN`, `STUDENT` |
| `modality` | `INDIVIDUAL`, `DUO`, `TRIO` |
| `pix_key_type` | `CPF`, `CNPJ`, `EMAIL`, `PHONE`, `RANDOM` |
| `payment_status` | `AWAITING_PAYMENT`, `PAYMENT_REPORTED`, `CONFIRMED`, `REJECTED`, `CANCELLED` |
| `wallet_status` | `ACTIVE`, `DEPLETED`, `EXPIRED` |
| `booking_status` | `PENDING`, `CONFIRMED`, `REJECTED`, `RESCHEDULE_REQUESTED`, `COMPLETED`, `CANCELLED`, `NO_SHOW` |
| `credit_tx_type` | `ISSUED`, `RESERVE`, `RELEASE`, `CONSUME`, `EXPIRE`, `FORFEIT` |
| `block_kind` | `BLOCK`, `VACATION` |
| `notification_type` | `PURCHASE_CREATED`, `PAYMENT_REPORTED`, `PAYMENT_CONFIRMED`, `PAYMENT_REJECTED`, `BOOKING_REQUESTED`, `BOOKING_CONFIRMED`, `BOOKING_REJECTED`, `BOOKING_CHANGE_PROPOSED`, `BOOKING_CANCELLED` |

Os rótulos em português ficam na camada `domain`, não no banco.

## Tabelas

### profiles

Espelha `auth.users`. Criada por trigger no cadastro.

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | Igual a `auth.users.id` |
| `full_name text` | Obrigatório, nome informado no cadastro |
| `phone text` | Obrigatório no cadastro. Guardado só com dígitos, máscara na interface |
| `created_at`, `updated_at` | `timestamptz` |

O e-mail de login permanece em `auth.users`. A tela lê o e-mail pela sessão. Troca de e-mail e senha usa o fluxo do Supabase Auth. Nome e telefone são atualizados pelo próprio aluno em `profiles`.

### user_roles

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | |
| `user_id uuid` | FK `profiles`, `on delete cascade` |
| `role user_role` | |
| `created_at` | |

Único `(user_id, role)`. Na v1 o trigger coloca exatamente `STUDENT`. A promoção a `ADMIN` é SQL operacional, fora da interface. Um usuário pode, no desenho, ter os dois papéis; a v1 não oferece essa tela.

### coaches

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | |
| `profile_id uuid` | FK `profiles`, único, obrigatório |
| `display_name text` | Nome público. Sem valor inventado no seed: o administrador preenche |
| `bio text` | Pode ser vazio |
| `phone text`, `email text` | Contato público da landing |
| `photo_path text` | Caminho no bucket público `coach-media` |
| `is_active boolean` | Um professor inativo some da landing e não recebe compra nova |
| `created_at`, `updated_at` | |

### business_settings

Uma linha por professor. Único em `coach_id`.

| Coluna | Padrão | Regra |
| --- | --- | --- |
| `pix_holder_name text` | vazio | Obrigatório para vender |
| `pix_key_type` | nulo | |
| `pix_key text` | vazio | Nunca no código-fonte |
| `bank_name text` | vazio | |
| `pix_instructions text` | vazio | Texto livre curto |
| `min_booking_lead_hours integer` | 24 | `>= 0` |
| `cancel_refund_lead_hours integer` | 12 | `>= 0` |
| `default_validity_months integer` | 6 | `> 0`. Padrão de pacote novo, não reescreve o passado |
| `expiry_warning_days integer` | 30 | `>= 0` |
| `session_duration_minutes integer` | 60 | `> 0`. Vale para as três modalidades. O administrador altera nas configurações. A aula guarda uma cópia |
| `buffer_minutes integer` | 0 | `>= 0`. Folga entre aulas só para conflito de agenda |
| `updated_at`, `updated_by` | | |

Pix e estas regras não ficam na tabela pública do professor. A landing lê horas, prazo e validade por uma view `coach_public_rules`, sem colunas de Pix.

### packages

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | |
| `coach_id uuid` | FK, obrigatório |
| `name text` | |
| `modality modality` | |
| `price_cents integer` | `> 0` |
| `credit_quantity integer` | `> 0` |
| `validity_months integer` | `> 0` |
| `is_active boolean` | Pacote inativo não é vendido. Carteiras já criadas seguem |
| `sort_order integer` | |
| `created_at`, `updated_at` | |

Seed previsto, depois que o professor existir:

| Nome | Modalidade | Centavos | Créditos | Meses |
| --- | --- | ---: | ---: | ---: |
| Individual | `INDIVIDUAL` | 27000 | 5 | 6 |
| Dupla | `DUO` | 45000 | 5 | 6 |
| Trio | `TRIO` | 63000 | 5 | 6 |

### purchases

Pedido imutável. Não tem coluna de status.

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | |
| `buyer_id uuid` | FK `profiles`. Titular da carteira futura |
| `coach_id uuid` | FK |
| `package_id uuid` | FK `on delete restrict` |
| `package_name text` | Cópia |
| `modality modality` | Cópia |
| `price_cents integer` | Cópia |
| `credit_quantity integer` | Cópia |
| `validity_months integer` | Cópia |
| `created_at timestamptz` | |

### payments

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | |
| `purchase_id uuid` | FK única. Uma compra, um pagamento na v1 |
| `status payment_status` | Nasce `AWAITING_PAYMENT` |
| `reported_at timestamptz` | Quando o aluno informa |
| `confirmed_at timestamptz` | |
| `confirmed_by uuid` | FK `profiles`, administrador |
| `rejected_at`, `rejected_by`, `rejection_reason` | Motivo obrigatório na rejeição, visível ao aluno |
| `cancelled_at`, `cancelled_by` | |

Índice em `(status, reported_at)` para a fila de conferência.

### payment_receipts

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | |
| `payment_id uuid` | FK |
| `storage_path text` | Único. Sem URL pública |
| `original_name text` | Nome mostrado ao aluno |
| `mime_type text` | `application/pdf`, `image/jpeg`, `image/png` |
| `size_bytes integer` | `> 0` e `<= 5242880` |
| `uploaded_by uuid` | |
| `uploaded_at timestamptz` | |
| `is_current boolean` | No máximo um `true` por pagamento. Índice único parcial |

Arquivo antigo permanece no bucket quando o aluno substitui antes do envio definitivo, marcado `is_current = false`. Durante `PAYMENT_REPORTED` não há substituição.

### package_wallets

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | |
| `purchase_id uuid` | FK única |
| `buyer_id uuid` | Cópia do titular, para RLS simples |
| `coach_id uuid` | |
| `package_id uuid` | |
| `modality modality` | |
| `total_credits integer` | `> 0`, imutável depois da emissão |
| `available_credits integer` | `>= 0` |
| `reserved_credits integer` | `>= 0` |
| `consumed_credits integer` | `>= 0` |
| `expired_credits integer` | `>= 0` |
| `activated_at timestamptz` | Instante da confirmação |
| `valid_until date` | Último dia inclusive, calendário de São Paulo |
| `status wallet_status` | |
| `created_at` | |

Checks:

```text
available_credits + reserved_credits + consumed_credits + expired_credits = total_credits
available_credits >= 0
reserved_credits >= 0
consumed_credits >= 0
expired_credits >= 0
```

Status derivado pela própria função, nunca pela tela:

| Status | Quando |
| --- | --- |
| `DEPLETED` | Disponível, reservado e expirado estão em zero. Tudo foi consumido |
| `EXPIRED` | Entrou crédito em `expired_credits` e não há mais reserva em aberto |
| `ACTIVE` | Há crédito disponível dentro da validade, ou ainda há crédito reservado de aula já confirmada |

Uma aula confirmada para o último dia válido não perde a reserva quando o dia vira. A carteira segue `ACTIVE` até essa aula ser liquidada. Só o que estava disponível e não foi usado segue para `EXPIRE`.

### authorized_participants

Agenda pessoal do titular. Não autentica e não recebe crédito.

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | |
| `owner_id uuid` | FK `profiles` |
| `full_name text` | Obrigatório |
| `phone text` | Opcional |
| `notes text` | Opcional |
| `created_at` | |
| `archived_at timestamptz` | Arquivar em vez de apagar, para não quebrar o histórico |

### bookings

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | |
| `wallet_id uuid` | FK |
| `buyer_id uuid` | Titular, cópia para RLS |
| `coach_id uuid` | |
| `modality modality` | Igual à carteira |
| `status booking_status` | Nasce `PENDING` |
| `requested_start timestamptz` | Horário pedido pelo aluno |
| `requested_end timestamptz` | Início mais a duração copiada na criação |
| `proposed_start timestamptz` | Preenchido só em `RESCHEDULE_REQUESTED` |
| `proposed_end timestamptz` | |
| `scheduled_start timestamptz` | Preenchido em `CONFIRMED` |
| `scheduled_end timestamptz` | Fim da aula, sem a folga |
| `blocks_until timestamptz` | Fim da aula mais `buffer_minutes`. É o intervalo da exclusão |
| `duration_minutes integer` | Cópia de `session_duration_minutes` no momento do pedido. Mudar a configuração depois não altera esta aula |
| `student_notes text` | |
| `admin_notes text` | |
| `rejection_reason text` | |
| `cancel_reason text` | |
| `cancelled_at`, `cancelled_by` | |
| `confirmed_at`, `confirmed_by` | |
| `completed_at` | |
| `no_show_at` | |
| `created_at` | |

Constraint de não sobreposição, só para aula confirmada:

```text
exclude using gist (
  coach_id with =,
  tstzrange(scheduled_start, blocks_until, '[)') with &&
)
where (status = 'CONFIRMED')
```

`PENDING` e `RESCHEDULE_REQUESTED` não ocupam horário. Duas pessoas podem pedir o mesmo intervalo. A segunda confirmação perde na constraint e recebe `PFB_SLOT_CONFLICT`.

Índices: `(buyer_id, created_at desc)`, `(coach_id, scheduled_start)` onde o status é `CONFIRMED`, `(coach_id, status, requested_start)`.

### booking_participants

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | |
| `booking_id uuid` | FK `on delete cascade` |
| `saved_participant_id uuid` | FK opcional. Nulo se a pessoa foi digitada na hora |
| `full_name text` | Cópia obrigatória |
| `phone text` | Cópia, pode ser nula |
| `notes text` | |

A quantidade certa (1, 2 ou 3) é exigida pela função, na mesma transação da criação. Não dá para expressar “exatamente N conforme a modalidade” só com check de tabela, porque a modalidade está no agendamento.

### credit_transactions

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | |
| `wallet_id uuid` | FK |
| `booking_id uuid` | FK opcional |
| `payment_id uuid` | FK opcional |
| `type credit_tx_type` | |
| `quantity integer` | `> 0`. O sinal está no tipo, não no número |
| `idempotency_key text` | Único em toda a tabela |
| `actor_id uuid` | Nulo só na expiração automática |
| `description text` | Frase curta em português |
| `created_at timestamptz` | |

Chaves de idempotência:

| Operação | Chave |
| --- | --- |
| Emissão | `issue:{payment_id}` |
| Reserva | `reserve:{booking_id}` |
| Liquidação, seja devolução ou consumo | `settle:{booking_id}` |
| Expiração da sobra disponível | `expire:{wallet_id}:{valid_until}` |
| Reserva desfeita depois do vencimento | `settle:{booking_id}` com tipo `FORFEIT` |

`settle` é uma chave só. A mesma aula não devolve e consome. A mesma confirmação de pagamento não emite duas vezes. A trava `for update` reduz a corrida; a chave única encerra a corrida.

Efeito de cada tipo, sempre com a linha da carteira travada:

| Tipo | Disponível | Reservado | Consumido | Expirado |
| --- | ---: | ---: | ---: | ---: |
| `ISSUED` | +n | | | |
| `RESERVE` | −1 | +1 | | |
| `RELEASE` | +1 | −1 | | |
| `CONSUME` | | −1 | +1 | |
| `EXPIRE` | −n | | | +n |
| `FORFEIT` | | −1 | | +1 |

Não há movimento que saia de disponível direto para consumido. Consumo parte de crédito já reservado.

`FORFEIT` existe por causa da decisão D3. Uma aula pode estar marcada para depois de `valid_until`, com o crédito já reservado. Se essa reserva for desfeita quando a data local de hoje já passou de `valid_until`, o crédito vai para expirado. Ele não volta para disponível, senão a carteira vencida ganharia saldo novo.

### coach_availability

Janela recorrente. Não é a lista de aulas.

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | |
| `coach_id uuid` | FK |
| `weekday smallint` | 0 domingo a 6 sábado, no calendário de São Paulo |
| `start_time time` | |
| `end_time time` | `end_time > start_time`. Sem cruzar meia-noite na v1 |
| `created_at` | |

Sobreposição no mesmo dia é rejeitada na função de gravação.

### coach_blocked_slots

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | |
| `coach_id uuid` | FK |
| `starts_at`, `ends_at` | `ends_at > starts_at` |
| `kind block_kind` | `BLOCK` ou `VACATION` |
| `reason text` | |
| `created_by uuid` | |
| `created_at` | |

Índice GiST em `tstzrange(starts_at, ends_at, '[)')` para a consulta de conflito.

### notifications

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | |
| `user_id uuid` | Destinatário |
| `type notification_type` | |
| `title text`, `body text` | |
| `entity_type text`, `entity_id uuid` | Ligação frouxa com a compra ou a aula |
| `read_at timestamptz` | Nulo até a leitura |
| `created_at` | |
| `channel text` | Sempre `IN_APP` na v1. Coluna existe para um canal futuro, sem worker |

Índice `(user_id, created_at desc)`.

### audit_logs

Append-only. Sem política de update ou delete para os papéis da aplicação.

| Coluna | Regra |
| --- | --- |
| `id uuid` PK | |
| `actor_id uuid` | Nulo na expiração automática |
| `action text` | Ex.: `payment.confirm`, `booking.cancel` |
| `entity_type text`, `entity_id uuid` | |
| `metadata jsonb` | Sem arquivo, sem chave Pix, sem senha |
| `created_at` | |

## Integridade entre tabelas

- Apagar usuário não apaga compra, pagamento, carteira, extrato nem aula. Essas FKs ficam `on delete restrict`. O que pode sumir em cascata é papel, participante salvo e aviso.
- Pacote referenciado por compra não pode ser apagado. Pode ser desativado.
- Confirmação de pagamento insere carteira e movimento `ISSUED` na mesma transação. Se um falha, os dois falham.
- Não existe carteira com `purchase_id` repetido.
- Não existe segundo movimento com a mesma `idempotency_key`.

## Validade de seis meses

Função única, usada pela confirmação de pagamento e documentada aqui para não ser reimplementada na tela:

```text
local_date = (activated_at AT TIME ZONE 'America/Sao_Paulo')::date
valid_until = (local_date + make_interval(months => validity_months))::date
```

O PostgreSQL encurta o dia quando o mês de destino é mais curto. A spec usa essa conta no exemplo de 01/12/2026 para 01/06/2027.

| Confirmação em São Paulo | Meses | Último dia inclusive |
| --- | ---: | --- |
| 01/12/2026 | 6 | 01/06/2027 |
| 31/08/2026 | 6 | 28/02/2027 |
| 31/08/2027 | 6 | 29/02/2028 |
| 31/03/2026 | 6 | 30/09/2026 |
| 31/01/2026 | 6 | 31/07/2026 |
| 28/02/2027 | 6 | 28/08/2027 |

O crédito disponível só pode ser reservado enquanto a data local de hoje for menor ou igual a `valid_until`. O instante exato de corte é meia-noite do dia seguinte em São Paulo.

Decisão D3, validada: a data da aula pode ser posterior a `valid_until`. O que a confirmação exige é a carteira ainda válida naquele instante. A reserva feita antes do corte permanece até a aula ser liquidada, mesmo que o dia da aula já esteja fora da validade.

“Perto do vencimento” é `valid_until <= hoje + expiry_warning_days`, com a carteira ainda `ACTIVE` e algum crédito disponível ou reservado. O aviso usa 30 dias, valor configurável em `expiry_warning_days`.

## Storage

| Bucket | Acesso | Conteúdo |
| --- | --- | --- |
| `payment-receipts` | Privado | PDF, JPG, JPEG, PNG até 5 MB |
| `coach-media` | Leitura pública, escrita só do administrador | Foto do professor |

Caminho do comprovante: `{buyer_id}/{purchase_id}/{receipt_id}.{ext}`.

MIME permitido bate com a extensão. Arquivo com extensão trocada é recusado no Route Handler antes de chegar ao bucket. A política do Storage repete a restrição de pasta: o aluno só escreve debaixo do próprio `buyer_id`, e somente enquanto a função ainda aceitaria o envio.
