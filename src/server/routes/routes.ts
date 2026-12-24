import { DevvitRouteDefinition } from "devvit-routes-helper";
import { triggerRoutes } from "../triggers";
import { validatorRoutes } from "../validators";
import { taskRoutes } from "../scheduler";
import { menuRoutes } from "../menus";
import { formRoutes } from "../forms";

export const routes: DevvitRouteDefinition = [
    ...triggerRoutes,
    ...validatorRoutes,
    ...taskRoutes,
    ...menuRoutes,
    ...formRoutes,
];
