
const { System, isPrivate, pinDl } = require("../lib/");
const { extractUrlsFromText, isUrl } = require("./client/");

System({
    pattern: "pinterest",
    fromMe: isPrivate,
    channel: true,
    type: "download",
    desc: "Pinterest downloader"
}, async (message, text) => {
    const match = (await extractUrlsFromText(
        text || message.reply_message?.text || ""
    ))[0];
    if (!match) return message.reply("_Please provide a Pinterest *URL*_");
    if (!isUrl(match) || !match.includes("pin.it") && !match.includes("pinterest.com")) return message.reply("_Please provide a valid Pinterest *URL*_");
    const result = await pinDl(match);
    if (!result?.url) return message.reply("*Unable to download Pinterest media*");
    return message.sendFromUrl(result.url, { caption: "_*Downloaded 🤍*_"});
});