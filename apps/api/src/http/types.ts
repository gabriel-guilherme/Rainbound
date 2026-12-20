import type { Me } from "@rainbound/core/auth/contracts";

export type AppEnv = {
  Variables: {
    user: Me;
    clientIp: string | null;
  };
};
