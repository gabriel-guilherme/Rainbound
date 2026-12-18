import type { OpenAPIHono } from "@hono/zod-openapi";

import type { AppEnv } from "../http/types";
import { accountRoutes } from "./account";
import { adminRoutes } from "./admin";
import { bookPageRoutes } from "./bookPage";
import { bookRoutes } from "./books";
import { bulkRoutes } from "./bulk";
import { catalogRoutes } from "./catalog";
import { exploreRoutes } from "./explore";
import { meRoutes } from "./me";
import { notificationStreamRoutes } from "./notificationStream";
import { readerRoutes } from "./reader";
import { seriesRoutes } from "./series";
import { socialRoutes } from "./social";
import { viewRoutes } from "./views";
import { widgetRoutes } from "./widgets";

export const v1Routes: OpenAPIHono<AppEnv>[] = [meRoutes, bookRoutes, bookPageRoutes, seriesRoutes, readerRoutes, socialRoutes, accountRoutes, adminRoutes, catalogRoutes, widgetRoutes, viewRoutes, exploreRoutes, bulkRoutes, notificationStreamRoutes];
