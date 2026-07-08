import { TriggerResponse } from "@devvit/web/shared";
import { Context } from "hono";
import { context, redis, scheduler } from "@devvit/web/server";
import { SchedulerJob } from "../scheduler";

export const handleAppUpgrade = async (c: Context) => {
    console.log(`App upgraded in subreddit ${context.subredditName} to version ${context.appVersion}`);

    // Delete Redis keys for legacy ban dates functionality
    await redis.del("userBanDates", "cleanupLog");

    // Delete unexpected jobs
    const knownJobs = new Set(Object.values(SchedulerJob) as string[]);
    const existingJobs = await scheduler.listJobs();
    for (const job of existingJobs) {
        if (!knownJobs.has(job.name)) {
            console.log(`Cancelling unexpected job: ${job.name}`);
            await scheduler.cancelJob(job.id);
        }
    }

    return c.json<TriggerResponse>({ message: "app upgrade handled" }, 200);
};
