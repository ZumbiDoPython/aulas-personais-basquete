export const bookingLabel: Record<string, string> = {
  PENDING: "Aguardando",
  CONFIRMED: "Confirmada",
  REJECTED: "Recusada",
  RESCHEDULE_REQUESTED: "Novo horário",
  COMPLETED: "Realizada",
  CANCELLED: "Cancelada",
  NO_SHOW: "Falta",
};

export const peopleByModality = {
  INDIVIDUAL: 1,
  DUO: 2,
  TRIO: 3,
} as const;

export function bookingErrorMessage(code: string | undefined) {
  const value = code ?? "";
  if (value.includes("PFB_DAY_CLOSED")) return "Esse dia está fechado. Escolha outra data.";
  if (value.includes("PFB_LEAD_TIME")) return "Peça com pelo menos 24 horas de antecedência.";
  if (value.includes("PFB_INSUFFICIENT_CREDITS")) return "Essa carteira não tem crédito livre.";
  if (value.includes("PFB_WALLET_INACTIVE")) return "Essa carteira não aceita novos pedidos.";
  if (value.includes("PFB_PARTICIPANT_COUNT")) return "Informe o número certo de participantes.";
  if (value.includes("PFB_PARTICIPANT_NAME")) return "Informe o nome de cada participante.";
  if (value.includes("PFB_INVALID_START")) return "Informe uma data e hora válidas.";
  if (value.includes("PFB_DAY_ALREADY_CLOSED")) return "Esse dia já está fechado.";
  if (value.includes("PFB_DAY_HAS_CLASS")) return "Há aula confirmada nesse dia. Cancele ou remarque antes de fechar.";
  if (value.includes("PFB_DAY_IN_PAST")) return "Não dá para fechar um dia que já passou.";
  if (value.includes("PFB_DAY_NOT_CLOSED")) return "Esse dia já está aberto.";
  return "Não foi possível concluir. Tente de novo.";
}

export function localDayFromInput(value: string) {
  return value.slice(0, 10);
}
