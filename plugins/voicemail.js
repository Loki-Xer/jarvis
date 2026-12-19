/*------------------------------------------------------------------------------------------------------------------------------------------------------


Copyright (C) 2023 Loki - Xer.
Licensed under the  GPL-3.0 License;
you may not use this file except in compliance with the License.
Jarvis - Loki-Xer 


------------------------------------------------------------------------------------------------------------------------------------------------------*/

const { System, setData, getData, config } = require("../lib");

System({
    pattern: "voicemail",
    fromMe: true,
    type: "manage",
    desc: "Set a voice mail audio that is sent when someone calls you",
}, async (message, match) => {
    const { voicemail } = await getData(message.user.jid);
    const buffer = await (await import("node:fs/promises")).readFile("./plugins/assets/voicemail.mp3");
    const defeat = JSON.stringify({ mimetype: "audio/mpeg", base64: buffer.toString("base64") });
    const isActive = voicemail && voicemail.status == 'true' ? true : false;
    const data = voicemail && voicemail.message ? voicemail.message : defeat;
    if (config.REJECT_CALL) return await message.send("*Voice Mail Unavailable!*\n\n" + "Call rejection is currently enabled. To use voice mail, you need to disable it.\n\n" + "*How to disable it:*\n" + "• Use Settings cmd and turn off Call Rejection.\n" + "• Or use the `setvar REJECT_CALL false` command.");
    if (match === 'reset') {
        await setData(message.user.jid, defeat, isActive ? "true" : "false", "voicemail");
        return await message.reply("_*voice mail reset to default*_");
    } else if (match === "off" || match === 'disable') {
        if (!isActive) return await message.send("*Voice mail is not actived*");
        await setData(message.user.jid, data, "false", "voicemail");
        return await message.reply("_*voice mail disabled*_");
    } else if (match === "on" || match === 'active') {
        if (isActive) return await message.send("*Voice mail is active already*");
        await setData(message.user.jid, data, "true", "voicemail");
        return await message.reply("_*voice mail enabled*_");
    } else if (message.quoted && message.reply_message.audio) {
        const buffer = await message.reply_message.download('buffer');
        const newdata = JSON.stringify({
            mimetype: message.reply_message.msg?.mimetype || 'audio/mpeg',
            base64: buffer.toString('base64'),
        });
        await setData(message.user.jid, newdata, isActive ? "true" : "false", "voicemail");
        return await message.reply("_*voice mail updated*_");
    } else {
        return await message.send(`\n*The voice mail is ${isActive ? "active" : "not active"} now*\n\n*Reply to a audio to set as voice mail !*`, { values: [{ displayText: "*Reset voice mail*", id: "voicemail reset" }, { displayText: isActive ? "*Disable voice mail*" : "*Active voice mail*", id: isActive ? "voicemail off" : "voicemail on" }], onlyOnce: true, withPrefix: true, participates: [message.sender]}, "poll");
    }
});