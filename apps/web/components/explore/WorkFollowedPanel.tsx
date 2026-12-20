import Link from "next/link";

import Avatar from "@/components/profile/Avatar";
import { formatAverage } from "@rainbound/core/works/rules";
import type { ExploreWorkPage } from "@rainbound/core/works/server/workPage";

import WorkPanel from "./WorkPanel";

/*
 * Páginas da obra e da série: quem você segue (perfis públicos) que a tem,
 * com o status e a nota, com uma casa como a nota média (na série, a média
 * dos volumes que a pessoa avaliou: 5, 5, 5 e 4 dão 4,8, não 5).
 */
export default function WorkFollowedPanel({
  work,
  emptyText = "Ninguém que você segue tem esta obra na estante.",
}: {
  work: Pick<ExploreWorkPage, "followed">;
  emptyText?: string;
}) {
  return (
    <WorkPanel id="seguidos" title="Quem você segue" hint="Só perfis públicos.">
      {work.followed.length === 0 ? (
        <p className="text-sm text-contrast/65">{emptyText}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {work.followed.map((person) => (
            <li key={person.username} className="flex items-center gap-3">
              <Avatar avatar={person.avatar} size={36} />
              <Link href={`/u/${person.username}`} className="group min-w-0 flex-1 text-sm">
                <span className="block truncate text-contrast group-hover:underline">{person.name}</span>
                <span className="block truncate text-xs text-contrast/65">@{person.username}</span>
              </Link>
              <span className="shrink-0 text-xs text-contrast/80">
                {person.status}
                {person.rating ? ` · ★ ${formatAverage(person.rating)}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </WorkPanel>
  );
}
