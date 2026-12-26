
const { System, isPrivate, config } = require("../lib/");
const { getJson, sleep } = require("./client/");

System({
    pattern: "(ts|tg)",
    fromMe: isPrivate,
    type: "download",
    desc: "Telegram sticker pack downloader"
}, async (message, match) => {
    match = match || message.reply_message?.text;
    if (!match) return message.reply("_Enter a Telegram sticker URL_\nExample: https://t.me/addstickers/pack");
    const packid = match.split("/addstickers/")[1]?.split(/[/?#]/)[0];
    if (!packid) return message.reply("_Invalid Telegram sticker URL_");
    const { result } = await getJson(
        `https://api.telegram.org/bot${config.TGTOKEN}/getStickerSet?name=${encodeURIComponent(packid)}`
    );
    if (!result) return message.reply("_Sticker set not found_");
    if (result.stickers.some(s => s.is_animated)) {
        return message.reply("_Animated (.tgs) stickers are not supported_");
    }
    const [packname, author] = config.STICKER_PACKNAME.split(";");
    const total = result.stickers.length;

    await message.reply(
        `*Pack:* ${result.title}\n*Total stickers:* ${total}\n_Sending sticker pack..._`
    );
    const items = [];
    for (const sticker of result.stickers) {
        await sleep(1500);

        const f = await getJson(
            `https://api.telegram.org/bot${config.TGTOKEN}/getFile?file_id=${sticker.file_id}`
        );

        if (f?.result?.file_path) {
            items.push({
                data: `https://api.telegram.org/file/bot${config.TGTOKEN}/${f.result.file_path}`,
                emojis: [sticker.emoji || "😀"],
                packname,
                author
            });
        }
    }
    
    const chunks = [];

    for (let i = 0; i < items.length; i += 60) {
        chunks.push(items.slice(i, i + 60));
    }

    for (let i = 0; i < chunks.length; i++) {
        await message.reply({
            name: chunks.length > 1 ? `${result.title} ${i + 1}` : result.title,
            publisher: author || "Jarvis",
            description: packname || result.title,
            stickers: chunks[i]
        }, "stickerPack");
    }
    return message.reply("Done 🤍");
});
