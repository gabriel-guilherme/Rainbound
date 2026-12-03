import Link from "next/link";

import Avatar from "@/components/profile/Avatar";
import type { ExploreWorkPage } from "@/lib/works/workPage";

import WorkPanel from "./WorkPanel";

/* Página da obra: quem você segue (perfis públicos) que tem a obra, com o status e a nota. */
export default function WorkFollowedPanel({ work }: { work: ExploreWorkPage }) {
  return (
    <WorkPanel id="seguidos" title="Quem você segue" hint="Só perfis públicos.">
      {work.followed.length === 0 ? (
        <p className="text-sm text-contrast/65">Ninguém que você segue tem esta obra na estante.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {work.followed.map((person) => (
            <li key={person.username} className="flex items-center gap-3">
              <Avatar avatar={person.avatar} size={36} />
              <Link href={`/u/${person.username}`} className="min-w-0 flex-1 truncate text-sm text-contrast hover:underline">
                @{person.username}
              </Link>
              <span className="shrink-0 text-xs text-contrast/80">
                {person.status}
                {person.rating ? ` · ★ ${person.rating}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </WorkPanel>
  );
}
