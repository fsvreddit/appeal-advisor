import { SettingsValidationRequest, SettingsValidationResponse } from "@devvit/web/shared";
import { Context } from "hono";

export const validateWeeksBeforeReminderSetting = async (c: Context) => {
    const request = c.req.json<SettingsValidationRequest<number>>();

    const { value } = await request;
    if (value === undefined) {
        return c.json<SettingsValidationResponse>({ success: true }, 200);
    }

    if (!Number.isInteger(value)) {
        return c.json<SettingsValidationResponse>({ success: false, error: "Value must be a whole number." });
    }

    if (value < -1) {
        return c.json<SettingsValidationResponse>({ success: false, error: "Value must be -1 or greater." });
    }

    return c.json<SettingsValidationResponse>({ success: true }, 200);
};
