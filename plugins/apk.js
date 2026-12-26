
const { System, isPrivate, aptoide } = require("../lib/");

System({
    pattern: "(apk|app)",
    fromMe: isPrivate,
    type: "download",
    desc: "APK downloader"
}, async (message, match) => {
    match = message.quoted ? message.reply_message?.text : match;
    if (!match) return message.reply("*Enter an app name or package name*");
    const isPackage = /^\w+(\.\w+)+$/.test(match);
    const result = isPackage ? [{ packageName: match }] : await aptoide.search(match, 12);
    if (!result?.length) return message.reply("*No results found*");
    if (result.length > 1) {
        const values = result.map((v, i) => ({
            displayText: `*${i + 1}. ${v.name}*\n\n📦 ${v.packageName}\n\n${v.summary}`,
            id: `apk ${v.packageName}`
        }));

        return message.send(`〔 *APP SEARCH* 〕\n\n🔎 *Query:* ${match}\n📦 *Found:* ${result.length} apps\n\n_Select an app to download:_`, {
            values,
            onlyOnce: false,
            withPrefix: true,
            participates: [message.sender]
        }, "poll");
    }

    await message.send(`*Downloading:* ${result[0].packageName}`);
    const app = await aptoide.apk(result[0].packageName);
    if (!app?.apk) return message.reply("*APK download failed*");
    return message.reply({ url: app.apk }, {
        mimetype: "application/vnd.android.package-archive",
        fileName: `${app.name}.apk`,
        caption: `*App Name:* ${app.name}\n*Package:* ${app.packageName}\n*Version:* ${app.versionName}`,
        quoted: message.data
    }, "document");
});
