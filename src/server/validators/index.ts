import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { validateSubredditTerminology } from "./validateSubredditTerminology.js";
import { validateWeeksBeforeReminderSetting } from "./validateWeeksBeforeReminderSetting.js";

export const validatorRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.SettingsValidator,
        path: "/internal/validators/subreddit-terminology",
        handler: validateSubredditTerminology,
    },
    {
        type: DevvitRouteType.SettingsValidator,
        path: "/internal/validators/weeks-before-reminder-setting",
        handler: validateWeeksBeforeReminderSetting,
    },
];
