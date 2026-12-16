import type { SaveState } from "./useBookAutoSave";

export default function SaveStatus({
  state,
  message,
}: {
  state: SaveState;
  message: string;
}) {
  return (
    <p
      role="status"
      aria-live="polite"
      className={`text-xs font-normal ${
        state === "error" ? "text-danger" : "text-contrast/45"
      }`}
    >
      {message}
    </p>
  );
}
