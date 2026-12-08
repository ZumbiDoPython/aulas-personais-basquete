import Link from "next/link";
import { BadgeCheck, CalendarClock, QrCode, ShoppingBag } from "lucide-react";
import { packages as fallbackPackages, trainingRules, type CatalogPackage } from "@/lib/catalog";
import { formatBrl } from "@/lib/format";
import { Photo } from "./photo";

const skills = ["Drible", "Arremesso", "Passe", "Finalizações", "Tomada de decisão"];

const steps = [
  {
    title: "Escolha o pacote",
    text: "Individual, dupla ou trio. Cada contratação gera a própria compra.",
    icon: ShoppingBag,
  },
  {
    title: "Pague no Pix",
    text: "O pagamento vai direto ao professor. Você pode anexar o comprovante.",
    icon: QrCode,
  },
  {
    title: "Aguarde a confirmação",
    text: "Os créditos só entram quando o professor confirma o recebimento.",
    icon: BadgeCheck,
  },
  {
    title: "Agende no seu ritmo",
    text: "Peça data e horário. O professor confirma, recusa ou sugere outro momento.",
    icon: CalendarClock,
  },
];

const faqs = [
  {
    q: "O crédito é por pessoa?",
    a: "Não. Um crédito é uma sessão inteira. Na dupla, as duas pessoas usam um crédito. No trio, as três pessoas usam um crédito.",
  },
  {
    q: "Posso marcar a aula para outra pessoa?",
    a: "Sim. Quem compra é o titular da carteira e pode treinar, ou agendar para um filho, um amigo ou outro familiar. A outra pessoa não precisa de conta.",
  },
  {
    q: "Posso usar um pacote individual para treinar em dupla?",
    a: "Não. Cada pacote vale só para a modalidade contratada.",
  },
  {
    q: "Qual é a validade?",
    a: `Os pacotes valem ${trainingRules.validityMonths} meses a partir da confirmação do pagamento. Uma compra nova não renova a carteira anterior.`,
  },
  {
    q: "Com quanta antecedência peço a aula?",
    a: `O pedido precisa ser feito com pelo menos ${trainingRules.minBookingLeadHours} horas de antecedência.`,
  },
  {
    q: "O que acontece se eu cancelar?",
    a: `Com ${trainingRules.cancelRefundLeadHours} horas ou mais, o crédito reservado volta. Com menos de ${trainingRules.cancelRefundLeadHours} horas, o crédito é consumido.`,
  },
  {
    q: "Quanto tempo dura o treino?",
    a: `A sessão dura ${trainingRules.sessionDurationMinutes} minutos. O professor pode ajustar essa duração nas configurações.`,
  },
];

export function HomePage({ packages = fallbackPackages }: { packages?: readonly CatalogPackage[] }) {
  return (
    <>
      <section className="px-4 pt-6 md:px-5 md:pt-10">
        <div className="mx-auto grid max-w-6xl overflow-hidden rounded-[28px] border border-white/10 bg-card md:grid-cols-2">
          <Photo
            src="/professor/estudio.jpg"
            alt="Professor sorrindo, com uma bola de basquete no braço e apontando para a câmera."
            className="min-h-[420px] md:min-h-[640px]"
            imgClassName="object-[center_18%]"
            sizes="(max-width: 768px) 100vw, 50vw"
            preload
          />
          <div className="flex flex-col justify-end px-6 py-8 md:px-10 md:py-12">
            <p className="text-xs font-semibold tracking-[0.28em] text-court">
              PERSONAL FLEX BASQUETE
            </p>
            <h1 className="mt-4 max-w-md text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
              Treine no seu ritmo. Evolua no seu jogo.
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-muted md:text-lg">
              Compre seu pacote de aulas de basquete e utilize quando quiser, de
              acordo com sua disponibilidade e mediante agendamento.
            </p>
            <p className="mt-3 text-sm text-foreground">
              Treinos individuais, em duplas ou trios.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/#pacotes"
                className="inline-flex h-12 items-center justify-center rounded-full bg-court px-6 text-sm font-semibold text-court-ink"
              >
                Contratar pacote
              </Link>
              <Link
                href="/entrar"
                className="inline-flex h-12 items-center justify-center rounded-full border border-white/15 px-6 text-sm font-semibold"
              >
                Acessar a plataforma
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 md:py-24" aria-labelledby="fundamentos">
        <div className="max-w-2xl">
          <h2 id="fundamentos" className="text-3xl font-semibold tracking-tight md:text-4xl">
            Desenvolvimento técnico e físico.
          </h2>
          <p className="mt-4 text-lg text-muted">
            Você escolhe quando treinar. Eu preparo o treino para você.
          </p>
        </div>
        <ul className="mt-8 flex flex-wrap gap-3">
          {skills.map((skill) => (
            <li
              key={skill}
              className="rounded-full border border-white/10 bg-card px-4 py-2 text-sm"
            >
              <span className="mr-2 text-court" aria-hidden>
                —
              </span>
              {skill}
            </li>
          ))}
        </ul>
      </section>

      <section id="pacotes" className="scroll-mt-24 border-y border-white/10 bg-card/60">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Pacotes</h2>
              <p className="mt-3 max-w-xl text-muted">
                Pacotes com validade de {trainingRules.validityMonths} meses. Um
                crédito é uma sessão, não uma pessoa.
              </p>
            </div>
            <p className="text-sm text-muted">
              Sessão de {trainingRules.sessionDurationMinutes} minutos
            </p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {packages.map((item) => (
              <article
                key={item.slug}
                className="flex flex-col rounded-[24px] border border-white/10 bg-background p-6"
              >
                <h3 className="text-lg font-semibold">{item.name}</h3>
                <p className="mt-6 text-4xl font-semibold tracking-tight">
                  {formatBrl(item.priceCents)}
                </p>
                <p className="mt-3 text-muted">{item.summary}</p>
                <p className="mt-2 text-sm text-muted">
                  Exatamente {item.people} {item.people === 1 ? "pessoa" : "pessoas"} por
                  sessão.
                </p>
                <Link
                  href={`/contratar/${item.slug}`}
                  className="mt-8 inline-flex h-12 items-center justify-center rounded-full bg-court text-sm font-semibold text-court-ink"
                >
                  Contratar
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="professor" className="scroll-mt-24">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
              O mesmo olhar da quadra, no seu treino.
            </h2>
            <p className="mt-4 text-lg leading-8 text-muted">
              A aula é sua: individual, em dupla ou em trio. A leitura de jogo, a
              prancheta e a exigência vêm da quadra.
            </p>
          </div>
          <figure className="mt-10">
            <Photo
              src="/professor/equipe.jpg"
              alt="Professor ao lado de uma equipe feminina de basquete, posando na quadra embaixo da tabela."
              className="aspect-[16/10] rounded-[28px] border border-white/10 md:aspect-[21/9]"
              imgClassName="object-[center_40%]"
              sizes="(max-width: 1152px) 100vw, 1152px"
            />
            <figcaption className="mt-3 text-sm text-muted">
              Trabalho de equipe e treino personalizado no mesmo método.
            </figcaption>
          </figure>
          <div className="mt-4 grid gap-4 md:grid-cols-12">
            <figure className="md:col-span-7">
              <Photo
                src="/professor/prancheta.jpg"
                alt="Professor desenha uma jogada na prancheta, com atletas ao lado na quadra."
                className="aspect-[3/4] rounded-[28px] border border-white/10"
                imgClassName="object-[center_45%]"
                sizes="(max-width: 768px) 100vw, 60vw"
              />
              <figcaption className="mt-3 text-sm text-muted">
                A jogada sai da prancheta antes de ir para a quadra.
              </figcaption>
            </figure>
            <div className="grid gap-4 md:col-span-5">
              <figure>
                <Photo
                  src="/professor/agachado.jpg"
                  alt="Professor agachado na quadra, explicando um gesto com a mão."
                  className="aspect-[4/3] rounded-[28px] border border-white/10"
                  imgClassName="object-[center_30%]"
                  sizes="(max-width: 768px) 100vw, 40vw"
                />
              </figure>
              <figure>
                <Photo
                  src="/professor/lateral.jpg"
                  alt="Professor em pé na lateral da quadra, orientando durante o jogo."
                  className="aspect-[4/3] rounded-[28px] border border-white/10"
                  imgClassName="object-center"
                  sizes="(max-width: 768px) 100vw, 40vw"
                />
              </figure>
            </div>
          </div>
          <figure className="mt-4 md:ml-auto md:w-1/2">
            <Photo
              src="/professor/observando.jpg"
              alt="Professor em pé na quadra, com a mão no queixo, observando o treino."
              className="aspect-[4/5] rounded-[28px] border border-white/10"
              imgClassName="object-[center_20%]"
              sizes="(max-width: 768px) 100vw, 40vw"
            />
            <figcaption className="mt-3 text-sm text-muted">
              Cada sessão é preparada para quem vai treinar naquele horário.
            </figcaption>
          </figure>
        </div>
      </section>

      <section id="como-funciona" className="scroll-mt-24 border-t border-white/10">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Como funciona a contratação
          </h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.title}>
                <step.icon className="size-5 text-court" aria-hidden />
                <p className="mt-4 text-sm text-court">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-1 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="regras" className="scroll-mt-24 border-t border-white/10">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
              Regras de utilização
            </h2>
            <p className="mt-4 text-muted">
              O horário da plataforma é o de Brasília. O professor confirma o
              pagamento e a aula.
            </p>
          </div>
          <dl className="divide-y divide-white/10 border-y border-white/10">
            <div className="py-4">
              <dt className="font-semibold">Antecedência</dt>
              <dd className="mt-1 text-sm text-muted">
                Peça a aula com no mínimo {trainingRules.minBookingLeadHours} horas.
              </dd>
            </div>
            <div className="py-4">
              <dt className="font-semibold">Cancelamento</dt>
              <dd className="mt-1 text-sm text-muted">
                Com {trainingRules.cancelRefundLeadHours} horas ou mais, o crédito
                volta. Abaixo disso, o crédito é consumido.
              </dd>
            </div>
            <div className="py-4">
              <dt className="font-semibold">Validade</dt>
              <dd className="mt-1 text-sm text-muted">
                {trainingRules.validityMonths} meses contados da confirmação do
                pagamento. Cada compra tem a própria data.
              </dd>
            </div>
            <div className="py-4">
              <dt className="font-semibold">Compartilhamento</dt>
              <dd className="mt-1 text-sm text-muted">
                O titular usa os créditos para treinar com quem quiser. Não é
                preciso cadastrar a outra pessoa.
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="px-4 md:px-5">
        <div className="mx-auto grid max-w-6xl overflow-hidden rounded-[28px] border border-white/10 bg-card md:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col justify-center px-6 py-10 md:px-10">
            <p className="text-xs font-semibold tracking-[0.22em] text-court">
              PROJETO PERTH 2027
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight md:text-5xl">
              Representando o Brasil na Austrália.
            </h2>
            <p className="mt-4 max-w-md text-muted">
              O treino personalizado cabe na sua semana e aponta para o jogo que
              vem pela frente.
            </p>
          </div>
          <Photo
            src="/professor/lateral.jpg"
            alt="Professor orienta da lateral durante uma partida, com os braços abertos."
            className="min-h-[320px] md:min-h-[460px]"
            imgClassName="object-[center_35%]"
            sizes="(max-width: 768px) 100vw, 40vw"
          />
        </div>
      </section>

      <section id="perguntas" className="scroll-mt-24">
        <div className="mx-auto max-w-3xl px-5 py-16 md:py-24">
          <h2 className="text-3xl font-semibold tracking-tight">Perguntas frequentes</h2>
          <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
            {faqs.map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="flex cursor-pointer items-center justify-between gap-4 text-left font-medium">
                  {item.q}
                  <span className="text-court group-open:hidden" aria-hidden>
                    +
                  </span>
                  <span className="hidden text-court group-open:inline" aria-hidden>
                    –
                  </span>
                </summary>
                <p className="mt-3 max-w-xl text-sm leading-6 text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-20">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 rounded-[28px] bg-court px-6 py-10 text-court-ink md:flex-row md:items-center md:justify-between md:px-10">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">
              Escolha o pacote e treine no seu horário.
            </h2>
            <p className="mt-2 max-w-lg text-sm">
              A confirmação do pagamento libera os créditos. A aula entra na
              agenda quando o professor confirmar o horário.
            </p>
          </div>
          <Link
            href="/#pacotes"
            className="inline-flex h-12 shrink-0 items-center rounded-full bg-court-ink px-6 text-sm font-semibold text-foreground"
          >
            Ver pacotes
          </Link>
        </div>
      </section>
    </>
  );
}
