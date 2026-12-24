import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { handleAppInstall } from "./handleAppInstall.js";
import { handleAppUpgrade } from "./handleAppUpgrade.js";
import { handleModmail } from "./handleModmail.js";

export const triggerRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.Trigger,
        triggerType: "onAppInstall",
        path: "/internal/triggers/on-app-install",
        handler: handleAppInstall,
    },
    {
        type: DevvitRouteType.Trigger,
        triggerType: "onAppUpgrade",
        path: "/internal/triggers/on-app-upgrade",
        handler: handleAppUpgrade,
    },
    {
        type: DevvitRouteType.Trigger,
        triggerType: "onModMail",
        path: "/internal/triggers/on-modmail",
        handler: handleModmail,
    },
];
