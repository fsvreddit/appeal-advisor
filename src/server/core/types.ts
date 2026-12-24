import { MessageData } from "@devvit/web/server";

export interface ModmailMessage {
    conversationId: string;
    messageId: string;
    messageAuthor: string;
    participant: string;
    messageBody: string;
    messagesInConversation: MessageData[];
}

export type CallOpenAIData = {
    prompt: string;
    conversationId: string;
    jobGuid: string;
};

export type SendModmailAsyncData = {
    conversationId: string;
    message: string;
    jobGuid: string;
};
