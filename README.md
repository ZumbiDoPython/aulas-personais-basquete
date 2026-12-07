# Personal Flex Basquete

Plataforma web para venda de pacotes, controle de créditos e agendamento de aulas particulares de basquete.

Este repositório está na **Fase 1 — arquitetura e planejamento**. A aplicação ainda não foi iniciada. A implementação só começa depois da validação das decisões em aberto.

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [Visão e arquitetura](docs/arquitetura/01-arquitetura.md) | Stack, camadas, decisões fechadas, identidade, ambiente |
| [Modelo de dados](docs/arquitetura/02-modelo-de-dados.md) | Tabelas, relacionamentos, diagrama ER, integridade |
| [Regras e fluxos](docs/arquitetura/03-regras-e-fluxos.md) | Pagamento, créditos, agenda, cancelamento, validade |
| [Segurança](docs/arquitetura/04-seguranca.md) | RLS, funções SQL, storage, testes de acesso |
| [Estrutura e plano](docs/arquitetura/05-estrutura-e-plano.md) | Diretórios, fases 2 a 7, critério de saída |
| [Decisões para validação](docs/arquitetura/06-decisoes-para-validacao.md) | O que a especificação não fecha |

## Estado

- Fase atual: prévia local da divulgação. D1–D8 registradas. Duração inicial: 60 minutos, configurável
- Banco: não criado. Preços e regras da página saem de `src/lib/catalog.ts` até o Supabase entrar

## Rodar localmente

```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).
