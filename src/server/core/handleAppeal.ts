import { context, Post, reddit, scheduler, settings, SettingsValues } from "@devvit/web/server";
import { isT3, TriggerResponse } from "@devvit/web/shared";
import { format } from "date-fns";
import _ from "lodash";
import { AppSetting, CallOpenAIData, getAPIKey, getBanInfo, incrementAppealsThisMonth, ModmailMessage } from ".";
import OpenAI from "openai";
import { SchedulerJob } from "../scheduler";

async function getBasePrompt (appSettings: SettingsValues): Promise<string> {
    const promptSubreddit = appSettings[AppSetting.PromptSubreddit] as string | undefined ?? "fsvapps";
    const promptWikiPage = appSettings[AppSetting.PromptWikiPage] as string | undefined ?? "prompts/appeal-advisor";

    const wikiPage = await reddit.getWikiPage(promptSubreddit, promptWikiPage);
    return wikiPage.content.trim();
}

interface PostInfo {
    title: string;
    createdAt: Date;
    url?: string;
}

async function getUserHistoryForAppeal (username: string) {
    try {
        const user = await reddit.getUserByUsername(username);
        if (!user) {
            return;
        }

        const socialLinks = await user.getSocialLinks();

        const history = await reddit.getCommentsAndPostsByUser({
            username,
            limit: 100,
            sort: "new",
        }).all();

        const postInfoMap: Record<string, PostInfo> = {};
        const uniqueCommentPosts = _.uniq(history.filter(item => "postId" in item).map(comment => comment.postId));

        await Promise.all(uniqueCommentPosts.map(async (postId) => {
            let post: Post;
            try {
                post = await reddit.getPostById(postId);
            } catch (err) {
                const message = err instanceof Error ? err.message : String(err);
                console.error(`Failed to fetch post info for postId ${postId}:`, message);
                return;
            }

            postInfoMap[postId] = {
                title: post.title,
                createdAt: post.createdAt,
                url: post.url,
            };
        }));

        return {
            userInfo: {
                ...user.toJSON(),
                socialLinks: socialLinks.map(link => ({ title: link.title, url: link.outboundUrl })),
            },
            history: history.map((item) => {
                if ("parentId" in item) {
                    return {
                        type: "comment",
                        content: item.body,
                        karma: item.score,
                        subredditName: item.subredditName,
                        createdAt: item.createdAt,
                        isTopLevel: isT3(item.parentId),
                        edited: item.edited ? true : undefined,
                        removed: item.removed ? true : undefined,
                        parentPostInfo: postInfoMap[item.postId],
                    };
                } else {
                    return {
                        type: "post",
                        title: item.title,
                        content: item.body,
                        karma: item.score,
                        subredditName: item.subredditName,
                        createdAt: item.createdAt,
                        url: item.url,
                        isPinnedToProfile: item.stickied ? true : undefined,
                        edited: item.edited ? true : undefined,
                        removed: item.removed ? true : undefined,
                        nsfw: item.nsfw ? true : undefined,
                    };
                }
            }),
        };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
        console.error(`Error in getUserInfoForOpenAI for username ${username}:`, errorMessage);
    }
}

function getSubredditTerminology (appSettings: SettingsValues): Record<string, string> {
    const subTerminologyValue = appSettings[AppSetting.SubredditTerminology] as string | undefined;
    if (!subTerminologyValue) {
        return {};
    }

    const lines = subTerminologyValue.split("\n");
    const terminology: Record<string, string> = {};
    for (const line of lines) {
        const [term, meaning] = line.split(":").map(part => part.trim());
        if (term && meaning) {
            terminology[term] = meaning;
        }
    }
    return terminology;
}

function blockquoteText (text: string): string {
    return text.split("\n").map(line => `> ${line}`).join("\n");
}

export async function handleAppeal (messageBody: string, modmailMessage: ModmailMessage): Promise<TriggerResponse> {
    console.log(`Handling appeal for conversation ${modmailMessage.conversationId} from participant ${modmailMessage.participant}`);

    const apiKeyInformation = await getAPIKey();
    if (!apiKeyInformation.apiKey) {
        await reddit.modMail.reply({
            conversationId: modmailMessage.conversationId,
            body: `Sorry, but I am currently unable to analyze this appeal because there is no API key available and you are out of free appeals for this month.`,
            isInternal: true,
        });
        console.error("No API key available to handle appeal");
        return { message: "no API key available" };
    }

    const userHistory = await getUserHistoryForAppeal(modmailMessage.participant);
    if (!userHistory) {
        console.log(`User ${modmailMessage.participant} may be shadowbanned or suspended.`);
    }

    const appSettings = await settings.getAll();
    const basePrompt = await getBasePrompt(appSettings);

    let prompt = `${basePrompt}\n\n## User's appeal message:\n\n${blockquoteText(messageBody)}`;

    const banInfo = await getBanInfo(modmailMessage.participant);
    if (banInfo) {
        prompt += `\n\nThe user was banned on ${format(banInfo.banDate, "yyyy-MM-dd")}. This may be relevant context for evaluating the appeal.`;
        if (banInfo.note) {
            prompt += `\n\nThe moderator note associated with the ban is: "${banInfo.note}".`;
        }
    }

    const rules = await reddit.getRules(context.subredditName);
    if (rules.length > 0) {
        prompt += "\n\n## Subreddit rules:\n\n";
        for (const rule of rules) {
            prompt += `**${rule.shortName}**\n\n`;
            prompt += `${blockquoteText(rule.description)}\n\n`;
        }
    }

    const modNotes = await reddit.getModNotes({
        subreddit: context.subredditName,
        user: modmailMessage.participant,
        filter: "NOTE",
    }).all().then(notes => notes.filter(note => note.operator.name !== modmailMessage.participant));

    if (modNotes.length > 0) {
        prompt += "\n\n## Notes about the user left by moderators:\n\n";
        for (const note of modNotes.filter(note => note.userNote?.note)) {
            prompt += `* ${format(note.createdAt, "yyyy-MM-dd")}: ${note.userNote?.note}\n`;
            prompt += `${blockquoteText(note.userNote?.note ?? "")}\n\n`;
        }
    }

    const subredditTerminology = getSubredditTerminology(appSettings);
    if (Object.keys(subredditTerminology).length > 0) {
        prompt += "\n\n## Subreddit-specific terminology:\n\n";
        for (const [term, meaning] of Object.entries(subredditTerminology)) {
            prompt += `* **${term}**: ${meaning}\n`;
        }
    }

    prompt += "\n\n## JSON containing information about the user and their history:\n\n";
    prompt += JSON.stringify(userHistory, null, 2);

    const data: CallOpenAIData = {
        prompt,
        conversationId: modmailMessage.conversationId,
        jobGuid: crypto.randomUUID(),
    };

    // Actually do OpenAI call in a scheduled job to avoid hitting execution time limits for the trigger
    await scheduler.runJob({
        name: SchedulerJob.CallOpenAI,
        data,
        runAt: new Date(),
    });

    return { message: "scheduled OpenAI call" };
}

export async function callOpenAIAndRespond (prompt: string, conversationId: string) {
    const apiKeyInformation = await getAPIKey();

    if (!apiKeyInformation.apiKey) {
        await reddit.modMail.reply({
            conversationId,
            body: `Sorry, but I am currently unable to analyze this appeal because there is no API key available and you are out of free appeals for this month.`,
            isInternal: true,
        });
        console.error("No API key available to handle appeal");
        return;
    }

    const openAI = new OpenAI({ apiKey: apiKeyInformation.apiKey });
    const appSettings = await settings.getAll();
    const response = await openAI.responses.create({
        model: appSettings[AppSetting.OpenAIModel] as string || "gpt-5.4-mini",
        input: prompt,
        temperature: 0.2,
    });

    console.log(`Tokens used: ${response.usage?.total_tokens}`);

    await reddit.modMail.reply({
        conversationId,
        body: `${response.output_text}\n\n*This response is AI generated, and may not be 100% accurate. Use your judgment as a moderator to make the final decision on the appeal.*`,
        isInternal: true,
    });

    if (apiKeyInformation.type === "global") {
        await incrementAppealsThisMonth();
    }
}
