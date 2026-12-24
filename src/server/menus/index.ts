import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { setAPIKeyMenu } from "./setAPIKeyMenu.js";

export const menuRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.Menu,
        path: "/internal/menu/set-openai-key",
        handler: setAPIKeyMenu,
    },
];
