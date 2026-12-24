import { redis, scheduler } from "@devvit/web/server";
import { SchedulerJob } from "../scheduler";
import { UpgradeNotifierData } from "@fsvreddit/fsv-devvit-web-helpers";
import { AppSetting } from "./appSettings";

export async function handleAppInstallOrUpgrade () {
    // Delete Redis keys for legacy ban dates functionality
    await redis.del("userBanDates", "cleanupLog");

    // Delete unexpected jobs
    const knownJobs = new Set(Object.values(SchedulerJob) as string[]);

    const existingJobs = await scheduler.listJobs().then(jobs => jobs.filter(job => "cron" in job || !knownJobs.has(job.name)));
    await Promise.all(existingJobs.map(job => scheduler.cancelJob(job.id)));

    const randomMinute = Math.floor(Math.random() * 60);
    const randomHour = Math.floor(Math.random() * 24);

    await scheduler.runJob<UpgradeNotifierData>({
        name: SchedulerJob.UpgradeNotifier,
        cron: `${randomMinute} ${randomHour} * * *`,
        data: {
            appFriendlyName: "Appeal Advisor",
            settingName: AppSetting.UpgradeNotifier,
        },
    });
}
