"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";

import type { Avatar as AvatarData } from "@rainbound/core/profile/avatar";

import Avatar from "./Avatar";
import AvatarEditor from "./AvatarEditor";

type AvatarEditButtonProps = {
  avatar: AvatarData;
  size: number;
};

export default function AvatarEditButton({ avatar, size }: AvatarEditButtonProps) {
  const [isEditing, setIsEditing] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        aria-label="Trocar avatar"
        title="Trocar avatar"
        className="group relative shrink-0 cursor-pointer"
      >
        <Avatar avatar={avatar} size={size} />
        <span
          aria-hidden="true"
          className="absolute -bottom-1.5 -right-1.5 flex size-8 items-center justify-center bg-contrast text-primary shadow-[3px_3px_0_var(--color-shadow)] transition-transform group-hover:-translate-y-0.5"
        >
          <Pencil size={15} />
        </span>
      </button>

      {isEditing && <AvatarEditor avatar={avatar} onClose={() => setIsEditing(false)} />}
    </>
  );
}
