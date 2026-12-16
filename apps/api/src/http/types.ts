import type { Me } from "@rainbound/contracts/me";

export type AppEnv = {
  Variables: {
    user: Me;
    clientIp: string | null;
  };
};
