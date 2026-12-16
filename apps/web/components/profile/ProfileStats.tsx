import StatTiles from "@/components/common/StatTiles";

type ProfileStatsProps = {
  stats: {
    year: string;
    readThisYear: number;
    readingNow: number;
    secondsThisYear: number;
    currentStreak: number;
  };
};

function formatHours(seconds: number) {
  return seconds >= 3600 ? `${Math.floor(seconds / 3600)} h` : `${Math.floor(seconds / 60)} min`;
}

export default function ProfileStats({ stats }: ProfileStatsProps) {
  const items = [
    { value: String(stats.readThisYear), label: `lidos em ${stats.year}` },
    {
      value: String(stats.currentStreak),
      label: stats.currentStreak === 1 ? "dia seguido lendo" : "dias seguidos lendo",
    },
    { value: formatHours(stats.secondsThisYear), label: `lidas em ${stats.year}` },
    { value: String(stats.readingNow), label: "lendo agora" },
  ];

  return <StatTiles tiles={items} />;
}
