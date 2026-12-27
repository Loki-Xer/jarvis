const { System, isPrivate, instaDL, threads } = require("../lib/");
const {
    extractUrlsFromText,
    isUrl,
    resolveInstagramShare,
    isNeedResolve 
} = require("./client/");

System({
    pattern: "insta",
    fromMe: isPrivate,
    channel: true,
    type: "download",
    desc: "Instagram downloader"
}, async (message, match) => {
    let url = (await extractUrlsFromText(match || message.reply_message?.text || ""))[0];
    if (!url) return message.reply("*Please provide an Instagram url*");
    if (!isUrl(url)) return message.reply("*Please provide a valid Instagram url*");
    if (!url.includes("instagram.com")) return message.reply("*Please provide a valid Instagram url*")
    if (isNeedResolve(url)) url = await resolveInstagramShare(url);
    const result = await instaDL(url);
    if (!result || !result.length) return message.reply("*Example: .insta username/link*");
    if (result.length === 1 || message.isChannel) {
        for (const media of result) {
            await message.sendFromUrl(media.url, { quoted: message });
        }
        return message.reply("*Done ♥️*");
    };    
    const options = result.map((u, index) => ({
        displayText: `${index + 1}/${result.length}`,
        id: `sendurl ${u.url}`
    }));
    return message.send("\n*Instagram downloader*\n", {
        values: options,
        withPrefix: true,
        participates: [message.sender]
    }, "poll");
});

System({
    pattern: "story",
    fromMe: isPrivate,
    type: "download",
    desc: "Instagram story downloader"
}, async (message, match) => {
    match = match || message.reply_message?.text;
    if (!match) return message.reply("*Example: .story username/link*");

    if (!isUrl(match)) {
        match = `https://www.instagram.com/stories/${match}/`;
    }
    let url = (await extractUrlsFromText(match))[0];
    if (!url || !url.includes("instagram.com")) return message.reply("_*Provide a valid Instagram story URL*_");
    if (isNeedResolve(url)) url = await resolveInstagramShare(url);
    const result = await instaDL(url);
    if (!result || !result.length) return message.reply("*No story media found*");
    if (result.length === 1 || message.isChannel) {
        for (const media of result) {
            await message.sendFromUrl(media.url, { quoted: message });
        }
        return message.reply("*Done ♥️*");
    };
    const options = result.map((u, index) => ({
        displayText: `${index + 1}/${result.length}`,
        id: `sendurl ${u.url}`
    }));
    return message.send("\n*Story downloader*\n", {
        values: options,
        withPrefix: true,
        participates: [message.sender]
    }, "poll");
});


System({
    pattern: "(threads|thread)",
    fromMe: isPrivate,
    channel: true,
    type: "download",
    desc: "Threads downloader"
}, async (message, match) => {
    match = match || message.reply_message?.text;
    if (!match) return message.reply("*Example: .threads link*");
    let url = (await extractUrlsFromText(match))[0];
    if (!url || !url.includes("threads.com")) return message.reply("_*Provide a valid Threads URL*_");
    const result = await threads(url);
    if (!result || !result.length) return message.reply("*No media found*");
    if (result.length === 1) return message.sendFromUrl(result[0].url, { caption: "*Done ♥️*", quoted: message });
    
    const options = result.map((u, index) => ({
        displayText: `${index + 1}/${result.length}`,
        id: `sendurl ${u.url}`
    }));
    return message.send("\n*Threads downloader*\n", {
        values: options,
        withPrefix: true,
        participates: [message.sender]
    }, "poll");
});
