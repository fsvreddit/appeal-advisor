import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { SchedulerJob } from "./jobNames.js";
import { handleCallOpenAI } from "./handleCallOpenAI.js";
import { handleSendModmailAsync } from "./handleSendModmailAsync.js";
import { handleUpgradeNotifier } from "@fsvreddit/fsv-devvit-web-helpers";

export { SchedulerJob } from "./jobNames.js";

export const taskRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.Task,
        jobName: SchedulerJob.CallOpenAI,
        path: "/internal/scheduler/call-openai",
        handler: handleCallOpenAI,
    },
    {
        type: DevvitRouteType.Task,
        jobName: SchedulerJob.SendModmailAsync,
        path: "/internal/scheduler/send-modmail-async",
        handler: handleSendModmailAsync,
    },
    {
        type: DevvitRouteType.Task,
        jobName: SchedulerJob.UpgradeNotifier,
        path: "/internal/scheduler/upgrade-notifier",
        handler: handleUpgradeNotifier,
    },
];
