import { useEffect, useState } from "react";

import { getSkyColor } from "@rainbound/core/sky";

function currentHour() {
  const now = new Date();

  return now.getHours() + now.getMinutes() / 60;
}

/* A hora do céu da janela (com fração), atualizada a cada minuto. */
export function useSkyHour() {
  const [hour, setHour] = useState(currentHour);

  useEffect(() => {
    const interval = setInterval(() => setHour(currentHour()), 60_000);

    return () => clearInterval(interval);
  }, []);

  return hour;
}

/*
 * O céu está claro o bastante para os ícones escuros na barra do celular
 * (dia e pôr do sol)? De madrugada e à noite, ícones claros.
 */
export function isSkyBright(hour: number) {
  const [r, g, b] = getSkyColor(hour);

  return 0.299 * r + 0.587 * g + 0.114 * b > 140;
}
