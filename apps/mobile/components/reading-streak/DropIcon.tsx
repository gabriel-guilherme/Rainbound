import Svg, { Path } from "react-native-svg";

import palette from "@/theme/palette";

/* A gota da sequência (a mesma forma do site), cheia ou só o contorno. */
export default function DropIcon({ size = 18, color = palette.interaction, filled = true }: { size?: number; color?: string; filled?: boolean }) {
  return (
    <Svg width={size} height={size * 1.2} viewBox="0 0 84 100">
      <Path
        d="M42 4 C42 4 8 46 8 64 a34 34 0 0 0 68 0 C76 46 42 4 42 4z"
        fill={filled ? color : "none"}
        stroke={color}
        strokeWidth={filled ? 0 : 7}
      />
    </Svg>
  );
}
