"use client";

import { useState, useTransition } from "react";

import { updateProfileVisibility } from "@/app/profile/actions";
import SettingSwitch from "@/components/common/SettingSwitch";

export default function PrivacySettings({ isPublic }: { isPublic: boolean }) {
  const [value, setValue] = useState(isPublic);
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();

  function change(next: boolean) {
    const previous = value;

    setValue(next);
    setError("");

    startTransition(async () => {
      const result = await updateProfileVisibility(next);

      if (result.error) {
        setValue(previous);
        setError(result.error);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1 px-5 py-4 sm:px-6">
      <SettingSwitch label="Perfil público" checked={value} onChange={change} />
      <p className={`text-xs ${error ? "text-danger" : "text-contrast/70"}`} role={error ? "alert" : undefined}>
        {error ||
          (value
            ? "Quem entrar no seu perfil vê seus widgets e sua atividade."
            : "Os outros veem só o avatar, o nome e a bio.")}
      </p>
    </div>
  );
}
