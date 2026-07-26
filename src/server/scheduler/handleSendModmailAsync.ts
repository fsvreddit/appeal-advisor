import { Context } from "hono";
import { SendModmailAsyncData } from "../core";
import { reddit, TaskRequest, TaskResponse } from "@devvit/web/server";
import { hasTriggerBeenHandled } from "@fsvreddit/fsv-devvit-web-helpers";

export const handleSendModmailAsync = async (c: Context) => {
    const request = await c.req.json<TaskRequest<SendModmailAsyncData>>();

    if (await hasTriggerBeenHandled(`sendModmail:${request.data.jobGuid}`)) {
        console.warn(`Job with guid ${request.data.jobGuid} has already been handled. Skipping.`);
        return c.json<TaskResponse>({ message: "modmail message has already been sent" }, 200);
    }

    await reddit.modMail.reply({
        conversationId: request.data.conversationId,
        body: request.data.message,
        isInternal: true,
    });

    return c.json<TaskResponse>({ message: "modmail message sent successfully" }, 200);
};
