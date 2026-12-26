
const { System, isPrivate } = require("../lib/");
const { extractUrlsFromText, isUrl, getJson } = require("./client/");

System({
    pattern: "snap",
    fromMe: isPrivate,
    type: "download",
    desc: "Snapchat downloader",
    channel: true
}, async (message, match) => {
    const url = (await extractUrlsFromText(
        match || message.reply_message?.text || ""
    ))[0];
    if (!url) return message.reply("Please provide a Snapchat *URL*");
    if (!isUrl(url) || !url.includes("snapchat.com")) return message.reply("*Please provide a valid Snapchat URL*");
    const { result: data } = await getJson(api + "download/snapchat?url=" + encodeURIComponent(url));
    if (!data?.length) return message.reply("*No content found at the provided URL*");
    for (const media of data) {
        if (media?.url) {
            await message.sendFromUrl(media.url, {
                quoted: message.data
            });
        }
    }

    return message.reply("*Done ✨*");
});

System({
    pattern: "gitdl",
    fromMe: isPrivate,
    desc: "GitHub repository downloader",
    type: "download"
}, async (message, match) => {
    const url = (await extractUrlsFromText(
        match || message.reply_message?.text || ""
    ))[0];

    if (!url || !isUrl(url)) return message.reply("*Need a GitHub repository URL*");
    const parsed = url.match(
        /github\.com\/([^/]+)\/([^/?#]+)/
    );

    if (!parsed) return message.reply("*Invalid GitHub repository URL*");
    const user = parsed[1];
    const repo = parsed[2].replace(/\.git$/, "");
    const msg = await message.reply("_*Downloading 🪲*_");
    await message.reply({
        url: `https://api.github.com/repos/${user}/${repo}/zipball`
    }, {
        fileName: `${repo}.zip`,
        mimetype: "application/zip"
    }, "document");
    return msg.edit("_*Downloaded 🍓*_");
});

System({
    pattern: "sendurl",
    fromMe: isPrivate,
    type: "download",
    channel: true,
    desc: "Download media from URL"
}, async (message, text) => {
    const urls = await extractUrlsFromText(
        text || message.reply_message?.text || ""
    );
    if (!urls?.length) return message.reply("*Need a URL*");
    
    const quoted = {
        key: {
            fromMe: false,
            participant: "0@s.whatsapp.net",
            remoteJid: "status@broadcast",
            id: message.client.generateMessageId()
        },
        message: {
            extendedTextMessage: {
                text: "\n*Made With Love 🤍*"
            }
        }
    };

    for (const url of urls) {
        await message.sendFromUrl(url, {
            caption: "*Done ✨*",
            quoted
        });
    }

    return message;
});
