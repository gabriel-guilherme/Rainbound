import { Bell, Heart, MessageCircle } from "lucide-react";

import Avatar from "@/components/profile/Avatar";

import { SAMPLE_CONVERSATION, SAMPLE_PEOPLE } from "./landingSamples";

function SampleComment({
  person,
  reply = false,
}: {
  person: (typeof SAMPLE_CONVERSATION)["comment"];
  reply?: boolean;
}) {
  return (
    <div className={`flex gap-2.5 ${reply ? "ml-8 border-l border-contrast/10 pl-3" : ""}`}>
      <Avatar avatar={person} size={reply ? 22 : 26} />
      <div className="min-w-0 text-[13px] leading-snug">
        <b className="font-semibold text-contrast">{person.name}</b>
        <p className="text-contrast/85">{person.text}</p>
        <p className="mt-1 flex gap-3 text-[11px] text-contrast/55">
          <span className="inline-flex items-center gap-1">
            <Heart size={11} />
            {person.likes}
          </span>
          <span>Responder</span>
        </p>
      </div>
    </div>
  );
}

/*
 * Cabeçalho de perfil (faixa de cor com a letra), a atividade de quem você
 * segue com curtidas e comentários, a conversa aberta com uma resposta e
 * um aviso.
 */
export default function PeoplePreview() {
  const [first, ...others] = SAMPLE_PEOPLE;

  return (
    <div className="grid items-start gap-4 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="overflow-hidden bg-primary">
        <div className="relative h-32 overflow-hidden bg-interaction-contrast">
          <span className="title-shelf absolute -bottom-10 -right-2 text-[13rem] text-contrast/90">
            M
          </span>
        </div>

        <div className="flex flex-col gap-3.5 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="title-shelf text-4xl text-contrast">Marina</p>
              <p className="text-[13px] text-contrast/55">@marina</p>
            </div>

            <span className="btn-shelf h-10 bg-danger text-primary shadow-hard-sm">
              Seguir
            </span>
          </div>

          <p className="text-sm text-contrast/70">Clássicos brasileiros e terror de vez em quando.</p>

          <div className="flex gap-5 text-xs text-contrast/55">
            <span><b className="title-shelf mr-1 text-2xl text-contrast">42</b>livros</span>
            <span><b className="title-shelf mr-1 text-2xl text-contrast">18</b>seguidores</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-4 bg-primary p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-contrast/55">Quem você segue</p>

          {[first, ...others].map((person, index) => (
            <div key={person.text} className="flex flex-col gap-3">
              <div className="flex items-center gap-3 text-sm leading-snug text-contrast/85">
                <Avatar avatar={person} size={32} />
                <span className="min-w-0 flex-1">
                  {person.text}
                  <span className="mt-0.5 flex items-center gap-3 text-xs text-contrast/55">
                    {person.when}
                    <span className={`inline-flex items-center gap-1 ${index === 0 ? "font-semibold text-danger" : ""}`}>
                      <Heart size={12} fill={index === 0 ? "currentColor" : "none"} />
                      {person.likes}
                    </span>
                    {person.comments > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle size={12} />
                        {person.comments}
                      </span>
                    )}
                  </span>
                </span>
              </div>

              {index === 0 && (
                <div className="flex flex-col gap-2.5 bg-darkest/40 p-3">
                  <SampleComment person={SAMPLE_CONVERSATION.comment} />
                  <SampleComment person={SAMPLE_CONVERSATION.reply} reply />
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2.5 bg-contrast px-3.5 py-3 text-[13px] text-primary shadow-[0_14px_24px_-12px_rgb(0_0_0)]">
          <Bell size={18} />
          <span>
            <b>Caio</b> respondeu seu comentário
          </span>
        </div>
      </div>
    </div>
  );
}
