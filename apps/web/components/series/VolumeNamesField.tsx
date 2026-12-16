import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import { formatVolumeNumber } from "@rainbound/core/series/rules";
import { VOLUME_NAME_MAX } from "@rainbound/core/series/titles";

type VolumeNamesFieldProps = {
  volumes: number[];
  names: Record<string, string>;
  onChange: (volume: number, name: string) => void;
  /* O padrão não tem o número: volumes sem nome ficam com o mesmo título. */
  withoutNumber: boolean;
};

/*
 * Nome de cada volume do lote, para a peça "Nome da obra" do título
 * ("Mar de Cinzas: A Queda"). Volume sem nome fica só com o resto do padrão.
 */
export default function VolumeNamesField({ volumes, names, onChange, withoutNumber }: VolumeNamesFieldProps) {
  const blank = volumes.filter((volume) => !names[String(volume)]?.trim()).length;

  return (
    <div className="flex flex-col gap-2">
      <span id="volume-names-label" className={labelClass}>Nome de cada volume</span>
      <p className="-mt-1 text-xs font-normal text-contrast/60">
        Entra no lugar da peça Nome da obra. Em branco, o volume fica só com o resto do título.
        {withoutNumber && blank > 1 && (
          <span className="text-danger">
            {" "}
            Sem o número no título, os {blank} volumes sem nome ficam com o mesmo título.
          </span>
        )}
      </p>

      <ol
        aria-labelledby="volume-names-label"
        className="flex max-h-96 flex-col gap-1.5 overflow-y-auto scrollbar-thin border border-contrast/15 bg-darkest p-2.5"
      >
        {volumes.map((volume) => (
          <li key={volume} className="flex items-center gap-3">
            <label htmlFor={`volume-name-${volume}`} className="w-16 shrink-0 text-right text-xs text-contrast/70">
              Vol. {formatVolumeNumber(volume)}
            </label>
            <input
              id={`volume-name-${volume}`}
              value={names[String(volume)] ?? ""}
              maxLength={VOLUME_NAME_MAX}
              placeholder="Nome da obra"
              onChange={(event) => onChange(volume, event.target.value)}
              className={`${fieldClass} font-normal`}
            />
          </li>
        ))}
      </ol>
    </div>
  );
}
