import type { ReactNode } from "react";

type SettingsSectionProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export default function SettingsSection({ title, description, children }: SettingsSectionProps) {
  return (
    <section aria-labelledby="settings-section-title" className="min-w-0 flex-[999_1_480px] bg-primary">
      <div className="border-b border-contrast/10 px-5 py-5 sm:px-6">
        <h2 id="settings-section-title" className="title-shelf text-4xl">
          {title}
        </h2>
        <p className="mt-1.5 text-sm text-contrast/70">{description}</p>
      </div>

      <div className="flex flex-col divide-y divide-contrast/10">{children}</div>
    </section>
  );
}
