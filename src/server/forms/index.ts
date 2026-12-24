import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { handleSetAPIKeyForm } from "./setAPIKeyForm.js";

export const formRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.Form,
        formName: "set-openai-key",
        path: "/internal/form/set-openai-key",
        handler: handleSetAPIKeyForm,
    },
];
