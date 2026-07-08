import { context, reddit } from "@devvit/web/server";

interface BanInfo {
    banDate: Date;
    daysLeft?: number;
    note?: string;
}

export async function getBanInfo (username: string): Promise<BanInfo | undefined> {
    const bannedUsers = await reddit.getBannedUsers({
        subredditName: context.subredditName,
        username,
    }).all();

    if (bannedUsers.length === 0) {
        return;
    }

    const bannedUser = bannedUsers[0];
    if (!bannedUser) {
        return;
    }

    return {
        banDate: bannedUser.date,
        daysLeft: bannedUser.daysLeft,
        note: bannedUser.note,
    };
}
