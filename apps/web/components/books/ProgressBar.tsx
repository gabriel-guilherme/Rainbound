type ProgressBarProps = {
  percentage: number;
};

export default function ProgressBar({ percentage }: ProgressBarProps) {
  const progress = Math.min(Math.max(percentage, 0), 100);

  return (
    <div className="text-xs text-contrast/70">
      <div className="mb-1 flex justify-end">
        <span>{Math.round(progress)}%</span>
      </div>

      <div
        role="progressbar"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progresso de leitura"
        className="h-2 w-full rounded-full bg-contrast/20"
      >
        <div
          className="h-2 rounded-full bg-interaction transition-all bar-grow"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
