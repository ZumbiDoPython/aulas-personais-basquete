# 06 — Decisões de negócio

Registro da validação feita em 1º de dezembro de 2026. D1 a D8 estão fechadas.

## D1 — Duração da aula — fechada

Individual, dupla e trio duram 60 minutos.

O valor mora em `business_settings.session_duration_minutes`, com padrão 60 e check `> 0`. O administrador altera esse número nas configurações. Não fica fixo no código. Cada pedido copia o valor para `bookings.duration_minutes`. Mudar a configuração depois não encolhe nem estica uma aula já pedida.

A folga entre aulas, `buffer_minutes`, começa em 0 e também é configurável. O conflito usa `[início, início + duração copiada + folga)`.

## D2 — Cancelamento feito pelo professor — fechada

Cancelamento do aluno segue a régua de 12 horas, lida em `cancel_refund_lead_hours`. Doze horas ou mais devolvem a reserva. Menos de doze consomem. No instante exato de 12 horas, devolve.

Cancelamento do professor devolve a reserva em qualquer antecedência, desde que a carteira ainda esteja na validade.

## D3 — Aula depois do vencimento — fechada

A carteira precisa estar válida no instante da confirmação. A data da aula pode ser posterior a `valid_until`.

Consequências que acompanham essa escolha:

- Pedir ou confirmar não recusa o horário por cair fora da validade.
- Confirmar depois que o dia da carteira venceu falha, mesmo que o pedido seja antigo.
- Reserva já feita não expira no virar do dia. Expira a sobra que ainda estava disponível.
- Se a reserva for desfeita quando a carteira já venceu, o movimento é `FORFEIT`: sai de reservado e entra em expirado. Não volta para disponível. Isso vale para o cancelamento precoce do aluno e para o cancelamento do professor. Sem esse passo, a decisão D2 reabriria saldo numa carteira vencida.

## D4 — Sugestão de horário e remarcação — fechada

Antes da confirmação, sugerir outro horário grava `RESCHEDULE_REQUESTED`, não reserva crédito e não ocupa a grade. O aluno aceita e a confirmação reserva, ou recusa e o pedido é cancelado sem crédito.

Depois da confirmação, remarcar troca o horário na hora, mantém `CONFIRMED` e mantém o crédito reservado. Se o horário novo conflitar com bloqueio ou com outra aula confirmada, nada muda.

## D5 — Janela semanal — fechada

Fora da janela semanal o professor vê um aviso e ainda pode confirmar. Bloqueio, férias e outra aula confirmada impedem a confirmação.

## D6 — Pedido pendente — fechada

Criar o pedido exige pelo menos um crédito disponível naquele instante e não grava reserva. Dois pedidos podem disputar o último crédito. O professor confirma um. O outro falha com saldo insuficiente. A tela diz que o pedido não garante vaga nem desconta crédito.

## D7 — Rejeição e compra confirmada — fechada

`REJECTED` volta para `PAYMENT_REPORTED` na mesma compra, com comprovante novo. O motivo anterior fica na auditoria. `CONFIRMED` não tem transição de saída nesta versão. Engano com a carteira ainda intacta se resolve por script operacional, não por botão.

## D8 — Comprovante — fechada

O anexo é opcional. “Já paguei” funciona sem arquivo. Só o administrador confirma o recebimento.

## Já estavam fechadas pela especificação

- Um crédito é uma sessão. Trio debita um crédito da carteira de trio.
- Cada compra confirmada tem a própria carteira e a própria validade.
- O participante não tem login nem carteira. O nome fica copiado na aula.
- O comprador só é participante se for informado na lista.
- Preço, créditos, modalidade, meses e duração da compra são cópia do catálogo naquele instante.
- O app Next.js não recebe a service role.
- Relógio de negócio: `America/Sao_Paulo`.
- “Aula próxima” e “perto do vencimento” aparecem por consulta. Não há job na v1.
- WhatsApp, gateway e segundo professor na interface ficam fora.
