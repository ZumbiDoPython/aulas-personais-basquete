# 03 — Regras e fluxos

As transições abaixo são as que a especificação determina, mais as decisões D1–D8 já validadas. O registro está em [06-decisoes-para-validacao.md](06-decisoes-para-validacao.md).

## Modalidades

| Modalidade | Pessoas na aula | Créditos da sessão | Carteira que pode pagar |
| --- | ---: | ---: | --- |
| Individual | 1 | 1 | Individual |
| Dupla | 2 | 1 | Dupla |
| Trio | 3 | 1 | Trio |

Carteira individual não paga dupla nem trio. A função compara a modalidade da carteira com a da aula e conta as linhas de `booking_participants`. Nome repetido é permitido: a spec não declara homônimos como inválidos. Nome em branco não é.

O titular pode treinar, pode mandar o filho, pode mandar um amigo. Todas as sessões saem da mesma carteira. O participante não cria conta e não ganha saldo.

## Catálogo e compra

1. Visitante vê pacotes ativos. Preço e créditos vêm de `packages`.
2. Aluno autenticado escolhe um pacote.
3. `create_purchase` confere pacote ativo, professor ativo e Pix preenchido.
4. Na mesma transação nascem a compra (cópias do preço, créditos, modalidade e meses) e o pagamento `AWAITING_PAYMENT`.
5. Nenhum crédito é criado nesse passo.
6. A tela mostra titular, tipo da chave, chave, banco e instruções lidas de `business_settings`.

Pacote desativado depois da compra não altera a compra. Mudança de preço não altera a compra.

### Estados do pagamento

```text
AWAITING_PAYMENT ---> PAYMENT_REPORTED ---> CONFIRMED
        |                   |                    |
        |                   v                    X  sem saída na v1
        +-----------> REJECTED
        |                   |
        +-----> CANCELLED <-+
```

| De | Para | Quem | Efeito |
| --- | --- | --- | --- |
| `AWAITING_PAYMENT` | `PAYMENT_REPORTED` | Aluno titular | Grava `reported_at`. Comprovante pode ir junto ou já estar anexado |
| `REJECTED` | `PAYMENT_REPORTED` | Aluno titular | Novo informe na mesma compra. Decisão D7 |
| `PAYMENT_REPORTED` | `CONFIRMED` | Administrador | Carteira + `ISSUED`. Recusa se o status já não for este |
| `PAYMENT_REPORTED` | `REJECTED` | Administrador | Motivo obrigatório. Crédito não nasce |
| `AWAITING_PAYMENT` ou `PAYMENT_REPORTED` ou `REJECTED` | `CANCELLED` | Titular ou administrador | Encerra a compra. Não apaga o histórico |
| `CONFIRMED` | qualquer outro | ninguém na v1 | Não há estorno de compra. Decisão D7 |

Confirmação, em uma transação:

1. Trava o pagamento.
2. Só segue se o status for `PAYMENT_REPORTED`.
3. Atualiza status, `confirmed_at` e `confirmed_by`.
4. Insere a carteira com `available = total`, reserva e consumo em zero, `activated_at = now()`, `valid_until` pela regra dos meses.
5. Insere `ISSUED` com chave `issue:{payment_id}`.
6. Grava auditoria e aviso ao aluno.

Uma segunda chamada não encontra `PAYMENT_REPORTED`. Se duas chamadas passarem do `if` ao mesmo tempo, a unicidade de `package_wallets.purchase_id` e da chave `issue:{payment_id}` faz uma delas abortar a transação inteira.

O aluno não possui política de update em `payments` nem em `package_wallets`.

### Comprovante

Formatos: PDF, JPG, JPEG, PNG. Teto: 5 MB. O comprovante é anexo, não é confirmação bancária.

- Antes do informe, o aluno pode substituir o arquivo. O anterior deixa de ser `is_current`.
- O botão “já paguei” chama `report_payment`. Com arquivo novo, o handler sobe o objeto e a função grava a linha e o status juntos.
- Em `PAYMENT_REPORTED`, a substituição é recusada com `PFB_RECEIPT_LOCKED`.
- Em `REJECTED`, um novo arquivo volta a ser aceito. Decisão D7.
- Em `CONFIRMED` ou `CANCELLED`, não há novo arquivo.

O administrador abre o comprovante por uma rota que gera URL assinada de 60 segundos, se a RLS permitir a leitura daquela linha. A URL não é persistida.

## Carteira

Exemplo da spec, três grandezas visíveis e a quarta só aparece quando algo vence:

| Campo | Valor |
| --- | ---: |
| Total | 5 |
| Utilizados | 2 |
| Reservados | 1 |
| Disponíveis | 2 |
| Expirados | 0 |
| Validade | 01/06/2027 |
| Status | Ativo |

A tela de carteira lista uma compra por card. O dashboard pode mostrar a soma de disponíveis e a soma de reservados, e ao lado a lista por pacote. A soma não substitui a lista.

Crédito expirado não é selecionável. Carteira expirada ou esgotada permanece no histórico.

Expiração preguiçosa: toda função que trava a carteira, se a data local de hoje for maior que `valid_until` e `available_credits > 0`, move essa sobra para `expired_credits` com a chave `expire:{wallet_id}:{valid_until}` e só então decide se a operação pode continuar. Reserva já feita não entra nessa sobra.

## Agendamento

O aluno não recebe a lista de horários livres do professor. Ele pede um dia e uma hora. O professor aceita, recusa ou sugere outro horário.

### Criação do pedido

`create_booking`, transação:

1. Sessão é o titular da carteira.
2. Carteira `ACTIVE` e modalidade igual à pedida.
3. Data local de hoje `<= valid_until`.
4. `available_credits >= 1` naquele instante. Isso não reserva.
5. Início pedido `>= now() + min_booking_lead_hours`. A spec cobra a antecedência na solicitação.
6. A data da aula pode passar de `valid_until`. Decisão D3. O pedido não é recusado por isso.
7. Número de participantes igual à modalidade.
8. Grava `PENDING`, participantes com nome copiado e `duration_minutes` copiado de `session_duration_minutes`. Nenhum movimento de crédito.

Consequência consciente, alinhada ao texto “pendente não reserva” e à decisão D6: dois pedidos podem ver o mesmo crédito disponível. Na confirmação, o segundo recebe `PFB_INSUFFICIENT_CREDITS`. A tela avisa que o pedido ainda não garante vaga nem desconta crédito. Não há teto artificial de pedidos pendentes.

O intervalo da aula é `[início, início + duration_minutes copiados no pedido)`. O padrão é 60 minutos para individual, dupla e trio. O administrador muda esse número nas configurações; a aula já pedida conserva a cópia. A folga `buffer_minutes` não alonga a aula; só alonga `blocks_until`, usado no conflito entre confirmadas.

### Estados da aula

```text
PENDING ---> CONFIRMED ---> COMPLETED
   |    \         |    \
   |     \        |     -> NO_SHOW
   |      \       v
   |       -> CANCELLED
   v
REJECTED

PENDING ---> RESCHEDULE_REQUESTED ---> CONFIRMED
                      |
                      v
                  CANCELLED
```

| De | Para | Quem | Crédito | Agenda |
| --- | --- | --- | --- | --- |
| `PENDING` | `CONFIRMED` | Administrador | Reserva 1 | Ocupa o horário pedido |
| `PENDING` | `REJECTED` | Administrador | Nada | Motivo visível ao aluno |
| `PENDING` | `RESCHEDULE_REQUESTED` | Administrador | Nada | Guarda `proposed_start`. Não ocupa a grade |
| `PENDING` ou `RESCHEDULE_REQUESTED` | `CANCELLED` | Titular ou administrador | Nada | |
| `RESCHEDULE_REQUESTED` | `CONFIRMED` | Titular, ao aceitar a sugestão | Reserva 1 | Ocupa o horário sugerido |
| `CONFIRMED` | `COMPLETED` | Administrador | Consome a reserva | Depois do início da aula |
| `CONFIRMED` | `NO_SHOW` | Administrador | Consome a reserva | Depois do início da aula |
| `CONFIRMED` | `CANCELLED` | Titular | Devolve se faltam 12 h ou mais; consome se falta menos | Libera o horário |
| `CONFIRMED` | `CANCELLED` | Administrador | Sempre devolve se a carteira ainda está na validade. Se já venceu, `FORFEIT`. Decisão D2 | Libera o horário |
| `CONFIRMED` | `CONFIRMED` | Administrador, remarcar | Reserva permanece | Troca início e fim se não houver conflito nem bloqueio. Decisão D4 |

`COMPLETED`, `NO_SHOW`, `REJECTED` e `CANCELLED` não têm saída.

### Confirmação

`confirm_booking` ou o aceite da sugestão usam a mesma rotina interna:

1. Chamador autorizado para aquela transição.
2. Trava aula e carteira.
3. Expira sobra, se a validade já passou.
4. Status de origem permitido.
5. Horário escolhido ainda no futuro. A data da aula pode ser depois de `valid_until`.
6. A carteira ainda está dentro da validade no instante da confirmação. Se o dia já virou, a confirmação falha mesmo que o pedido tenha sido feito antes.
7. `available_credits >= 1`.
8. Modalidade e participantes continuam coerentes.
9. Intervalo da aula não cruza `coach_blocked_slots`.
10. A exclusão GiST impede cruzar outra aula `CONFIRMED` do mesmo professor, já contando a folga.
11. Janela semanal: aviso visual, sem bloqueio. Decisão D5. Bloqueio, férias e outra aula confirmada continuam impedindo.
12. Insere `RESERVE` com chave `reserve:{booking_id}`.
13. Status `CONFIRMED`, preenche `scheduled_*`, `blocks_until`, `confirmed_at`, `confirmed_by`.
14. Auditoria e aviso.

A antecedência de 24 h não é reaplicada na confirmação. O professor pode confirmar em cima da hora um pedido que foi feito no prazo. Uma sugestão do professor pode ser para daqui a poucas horas, ou para uma data depois de `valid_until`, desde que o início esteja no futuro e a carteira ainda esteja válida no momento do aceite. Isso segue a frase da spec, que obriga a antecedência na solicitação do aluno, e a decisão D3.

Remarcação de aula já confirmada (`reschedule_confirmed_booking`) não mexe no crédito. Atualiza horários sob a mesma exclusão. Se o horário novo conflitar, a transação inteira falha e o horário antigo permanece. A sugestão feita antes da confirmação é outro gesto: não reserva e não ocupa a grade. Decisão D4. O horário novo de uma aula já confirmada também pode cair depois de `valid_until`.

### Cancelamento e falta

Diferença usada: `scheduled_start - instante_do_cancelamento`.

| Situação | Condição | Ledger | Chave |
| --- | --- | --- | --- |
| Aluno cancela cedo, carteira na validade | Diferença `>= cancel_refund_lead_hours` e hoje `<= valid_until` | `RELEASE` | `settle:{booking_id}` |
| Aluno cancela cedo, carteira vencida | A régua devolveria, mas hoje já passou de `valid_until` | `FORFEIT` | `settle:{booking_id}` |
| Aluno cancela tarde | Diferença `< cancel_refund_lead_hours` | `CONSUME` | `settle:{booking_id}` |
| Professor cancela, carteira na validade | Qualquer antecedência. Decisão D2 | `RELEASE` | `settle:{booking_id}` |
| Professor cancela, carteira vencida | A devolução não reabre saldo vencido | `FORFEIT` | `settle:{booking_id}` |
| Aula realizada | Status era `CONFIRMED` e `now() >= scheduled_start` | `CONSUME` | `settle:{booking_id}` |
| Falta | Mesma condição de tempo | `CONSUME` | `settle:{booking_id}` |

Doze horas cravadas devolvem o crédito. Um segundo a menos consome. Não se arredonda para “o mesmo dia”.

Pedido que ainda não foi confirmado cancela sem ledger, em qualquer antecedência. Não houve reserva para devolver.

Segunda chamada de liquidação encontra a chave `settle:{booking_id}` e responde `PFB_ALREADY_SETTLED`, sem alterar saldo.

`NO_SHOW` e `COMPLETED` só a partir de `CONFIRMED`, só pelo administrador, só quando a aula já começou. Cancelar antes do início segue a régua de 12 h, não a falta.

### O que a disponibilidade faz

- Dias e faixas horárias ajudam o professor a ler o pedido. A tela mostra “dentro da janela” ou “fora da janela”. Fora da janela, a confirmação continua permitida. Decisão D5.
- Bloqueio pontual, férias e indisponibilidade impedem confirmar e remarcar.
- Aula já confirmada impede outra confirmação no mesmo intervalo, incluindo a folga configurada.
- O aluno não usa essa grade para escolher um slot pronto. Ele continua informando data e hora desejadas.

## Avisos

Gravados na mesma transação:

| Fato | Destino |
| --- | --- |
| Compra criada | Aluno e administradores |
| Pagamento informado | Administradores |
| Pagamento confirmado ou rejeitado | Aluno |
| Aula solicitada | Administradores |
| Aula confirmada, recusada ou com sugestão | Aluno |
| Aula cancelada | A outra parte. Se o aluno cancela, avisam-se os administradores. Se o professor cancela, avisa-se o aluno |

Calculados na leitura, sem linha em `notifications`:

- Próxima aula confirmada.
- Aula confirmada nas próximas 24 h.
- Carteira ativa com `valid_until` dentro de `expiry_warning_days`.

Não há integração externa. `channel` fica `IN_APP` para um adaptador futuro publicar a mesma linha em outro meio.

## Painel

### Aluno

- Início: pacotes ativos, créditos disponíveis, créditos reservados, próxima aula, pedidos pendentes, carteiras perto do vencimento.
- Carteiras: uma a uma, com extrato.
- Compras: nova, detalhe, Pix, comprovante, informe, motivo de rejeição.
- Agenda: pedir, acompanhar, aceitar sugestão, cancelar.
- Participantes salvos.
- Perfil: nome e telefone. Senha pelo fluxo de recuperação.
- Avisos.

### Professor

- Dashboard com as contagens da spec.
- Receita confirmada: soma de `price_cents` das compras cujo pagamento está `CONFIRMED`. Cancelada e rejeitada ficam de fora.
- Créditos em circulação: `available_credits + reserved_credits` das carteiras `ACTIVE`. Consumido e expirado ficam de fora.
- Fila `PAYMENT_REPORTED`: aluno, pacote, valor, pedido, informe, comprovante, confirmar, rejeitar com motivo.
- Alunos: busca por nome e telefone, compras, carteiras, participantes e aulas.
- Pacotes: criar, editar, ligar, desligar. Sem apagar pacote que já teve compra.
- Agenda: dia, semana e mês. Confirmar, recusar, sugerir, remarcar, cancelar, concluir, falta, observação.
- Disponibilidade e bloqueios.
- Configurações do professor, do Pix e das regras numéricas.

Receita não é lançamento contábil. É a soma das compras confirmadas. Não há estorno parcial nessa conta na v1.

## Texto da landing

O texto comercial pedido na spec (promessa, modalidades, fundamentos técnicos, validade de seis meses, Projeto Perth 2027, como funciona, regras e perguntas) fica no código da página, porque não é dado operacional.

O que a landing lê do banco:

- Nome, foto, bio e contato do professor.
- Pacotes ativos, com preço e créditos.
- Antecedência mínima, prazo de cancelamento, duração da aula e validade, para as regras não divergirem da configuração.

Perguntas frequentes explicam, em linguagem de aluno: um crédito é uma sessão; dá para treinar com outra pessoa na sua carteira; o Pix é conferido pelo professor; a aula precisa ser pedida com a antecedência configurada; cancelar em cima da hora consome o crédito.
