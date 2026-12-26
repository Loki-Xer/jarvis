
const {
    System,
    isPrivate,
    spotifyMetaData,
    getPlaylistData,
    spotifyAlbum
} = require("../lib/");

const { extractUrlsFromText } = require("./client/");

System({
    pattern: "spotify",
    fromMe: isPrivate,
    type: "download",
    desc: "Spotify downloader"
}, async (message, match) => {
    const link = (await extractUrlsFromText(
        match || message.reply_message?.text || ""
    ))[0];

    if (!link || !link.includes("spotify.com/")) return message.reply("Give a valid Spotify *Url*");
    

    const formatTime = (ms) => {
        if (!ms) return "0:00";
        const sec = Math.floor(ms / 1000);
        return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
    };

    if (link.includes("/playlist/")) {
        const data = await getPlaylistData(link);
        if (!data?.tracks?.length) return message.reply("*No tracks found in this playlist*");
        const total = data.tracks.reduce((a, t) => a + (t.durationMs || 0), 0);

        const options = data.tracks.slice(0, 12).map((u) => ({
            displayText: `*Title:* ${u.title}\n*Author:* ${u.artist}\n*Duration:* ${u.durationFormatted || formatTime(u.durationMs)}`.slice(0, 98),
            id: `spotify ${u.spotifyUrl}`
        }));

        const header = [
            "*𝘚𝘱𝘰𝘵𝘪𝘧𝘺 𝘗𝘭𝘢𝘺𝘭𝘪𝘴𝘵*",
            "",
            `*Title:* ${data.name}`,
            `*Author:* ${data.owner}`,
            `*Tracks:* ${data.totalTracksReturned}`,
            `*Duration:* ${data.totalDurationFormatted || formatTime(total)}`,
            data.description ? `*Bio:* ${data.description}` : null,
            "",
            "_Select a track below to download:_"
        ].filter(Boolean).join("\n");

        return message.send(header, {
            values: options,
            withPrefix: true,
            participates: [message.sender]
        }, "poll");
    } else if (link.includes("/album/")) {
        const album = await spotifyAlbum(link);
        if (!album?.tracks?.length) return message.reply("*No tracks found in this album*");
        const meta = (!album.title || !album.description) ? await spotifyMetaData(link).catch(() => null) : null;
        const title = album.title || meta?.title || "Unknown";
        const description = album.description || meta?.description;

        const options = album.tracks.slice(0, 12).map((u) => ({
            displayText: `*Title:* ${u.name.replace(/\s*\(From ".*?"\)/i, "")}\n*Duration:* ${formatTime(u.duration)}`.slice(0, 98),
            id: `spotify ${u.url}`
        }));

        const header = [
            "*𝘚𝘱𝘰𝘵𝘪𝘧𝘺 𝘈𝘭𝘣𝘶𝘮*",
            "",
            `*Title:* ${title}`,
            `*Tracks:* ${album.tracks.length}`,
            `*Duration:* ${formatTime(album.tracks.reduce((a, t) => a + (t.duration || 0), 0))}`,
            description ? `*Bio:* ${description}` : null,
            "",
            "_Select a track below to download:_"
        ].filter(Boolean).join("\n");

        return message.send(header, {
            values: options,
            withPrefix: true,
            participates: [message.sender]
        }, "poll");
    }
    const meta = await spotifyMetaData(link);
    if (!meta) return message.reply("*Unable to fetch Spotify information*");
    const txt = `*_${meta.title}_*\n*_${meta.description}_*\n\n1. *Audio*\n2. *Video*\n\n_Reply with a number to download_`;
    return message.reply({ url: meta.thumbnail }, "image", {
        caption: txt
    });
});
