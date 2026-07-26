import { Context } from "hono";
import { TaskRequest, TaskResponse } from "@devvit/web/server";
import { callOpenAIAndRespond, CallOpenAIData } from "../core";
import { hasTriggerBeenHandled } from "@fsvreddit/fsv-devvit-web-helpers";

export const handleCallOpenAI = async (c: Context) => {
    const request = await c.req.json<TaskRequest<CallOpenAIData>>();

    if (await hasTriggerBeenHandled(`callOpenAI:${request.data.jobGuid}`)) {
        console.warn(`Job with guid ${request.data.jobGuid} has already been handled. Skipping.`);
        return c.json<TaskResponse>({ message: "OpenAI call has already been handled" }, 200);
    }

    await callOpenAIAndRespond(request.data.prompt, request.data.conversationId);

    return c.json<TaskResponse>({ message: "OpenAI called and response sent" }, 200);
};
