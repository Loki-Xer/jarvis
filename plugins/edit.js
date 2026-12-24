const { System } = require("../lib");

System({
    pattern: "edit",
    fromMe: true,
    type: "whatsapp",
    channel: true,
    desc: "Edit a message you sent (reply to it)",
}, async (message, match) => {
    const reply = message.reply_message;
    if (!message.quoted || !reply.fromMe) return await message.reply("_Reply to your own message_");
    if (!match) return await message.reply("_Example: edit new text_");
    return await message.editMessage(message.jid, match, reply.data.key);
});

System({
    pattern: "unedit",
    fromMe: true,
    type: "whatsapp",
    desc: "Show all edits of a message (reply to it)",
}, async (message, match) => {
    const list = message.quoted && message.store.edits.get(message.reply_message.id);
    if (!list || list.length < 2) return await message.reply("_Reply to an edited message_");
    const read = (m) => {
        const content = message.client.unwrap(m);
        const body = Object.values(content || {}).find((x) => x?.text || x?.caption);
        return content?.conversation || body?.text || body?.caption || "_no caption_";
    };
    const v = list[parseInt(match) - 1];
    if (match && !v) return await message.reply("_Only " + list.length + " versions found_");
    if (v) return await message.reply(read(v.message));
    return await message.reply("*Edit history*\n\n" + list.map((m, i) => "*" + (i + 1) + ".* " + read(m.message)).join("\n\n"));
});
