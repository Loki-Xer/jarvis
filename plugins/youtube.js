/*------------------------------------------------------------------------------------------------------------------------------------------------------


Copyright (C) 2023 Loki - Xer.
Licensed under the  GPL-3.0 License;
you may not use this file except in compliance with the License.
Jarvis - Loki-Xer 


------------------------------------------------------------------------------------------------------------------------------------------------------*/


const {
    yts,
    System,
    config,
    YtInfo,
    toAudio,
    youtube,
    isPrivate,
} = require('../lib/');
const { isUrl, getBuffer, AddMp3Meta, extractUrlsFromText } = require('./client/');



System({
      pattern: '(video|ytv)',
      fromMe: isPrivate,
      channel: true,
      type: 'download',
      desc: 'YouTube video downloader'
}, async (message, match) => {
    match = match || message.reply_message?.text;
    if (!match) return await message.reply('Give a YouTube video *Url* or *Query*');
    const matchUrl = (await extractUrlsFromText(match))[0];
    if (matchUrl && isUrl(matchUrl)) {
        const { title, url } = await youtube(matchUrl, "video");
        await message.reply(`_*downloading ${title}*_`);
        return await message.send({ url }, { caption: '*made with 🤍*', quoted: message.data }, 'video');
    } else {
        const result = await yts(match);
        if (!result?.length) return await message.reply("No YouTube videos found");
        const data = await youtube(result[0].url, "video");
        await message.reply(`_*downloading ${data.title}*_`);
        return await message.send({ url: data.url }, { caption: '*made with 🤍*', quoted: message.data }, 'video');
    };
});

System({
      pattern: '(yta|song)',
      fromMe: isPrivate,
      channel: true,
      type: 'download',
      desc: 'YouTube audio downloader'
}, async (message, match) => {
      match = match || message.reply_message.text;
      if (!match) return await message.reply('Give a YouTube video *Url* or *Query*');
      const matchUrl = (await extractUrlsFromText(match))[0];
      if (isUrl(matchUrl)) {
          const { url } = await youtube(matchUrl);
          const { title, author, thumbnail } = await YtInfo(matchUrl);
          await message.reply("_*" + "downloading " + title + "*_");
          const aud = await AddMp3Meta(await toAudio(await getBuffer(url)), await getBuffer(thumbnail), { title: title, body: author });
          return await message.reply(aud, { mimetype: 'audio/mpeg' }, "audio");
      } else {
          const { title, author, thumbnail, url } = (await yts(match))[0];
          await message.reply("_*" + "downloading " + title + "*_");
          const aud = await AddMp3Meta(await toAudio(await getBuffer((await youtube(url)).url)), await getBuffer(thumbnail), { title: title, body: author.name });
          return await message.reply(aud, { mimetype: 'audio/mpeg' }, "audio");
     }
});

System({
    pattern: 'play',
    fromMe: isPrivate,
    desc: 'YouTube video player',
    type: 'download',
    channel: true,
}, async (message, match) => {
      if (!match) return await message.reply('_Give a *Query* to play the song or video_');
      if (isUrl(match)) {
          let matchUrl = (await extractUrlsFromText(match))[0];
          const yt = await YtInfo(matchUrl);
          let txt = `*_${yt.title}_*\n\n\n\`\`\`1.⬢\`\`\` *audio*\n\`\`\`2.⬢\`\`\` *video*\n\n_*Send a number as a reply to download*_`;
          return await message.reply({ url : yt.thumbnail }, { caption: txt }, 'image');
      } else {
          const yt = (await yts(match))[0];
          let txt = `*_${yt.title}_*\n\n\n\`\`\`1.⬢\`\`\` *audio*\n\`\`\`2.⬢\`\`\` *video*\n\n_*Send a number as a reply to download*_`;
          return await message.reply({ url : yt.image }, { caption: txt }, 'image');
      }
});
  
  System({
    on: 'text',
    fromMe: isPrivate,
    dontAddCommandList: true,
    channel: true,
  }, async (message) => {
    if (message.isBot || !message.quoted) return false;
    if (!message.reply_message.fromMe || !message.reply_message.text) return false;
    if (!message.body.includes('⬢')) return false;
    let match = message.body.replace('⬢', '');
    if (message.body.includes('1')) {
      const ytAudio = (await yts(match))[0];
      const msg = await message.send(`_*Now playing : ${ytAudio.title} 🎶*_`);
      const data = config.AUDIO_DATA.split(';');
      const aud = await AddMp3Meta(await toAudio(await getBuffer((await youtube(ytAudio.url)).url), 'mp3'), await getBuffer(data[2]), { title: data[0], body: data[1], });
      await message.reply(aud, { mimetype: 'audio/mpeg', quoted: msg }, "audio");
    } else if (message.body.includes('2')) {
      const data = (await yts(match))[0];
      const q = await message.send(`_*Now playing : ${data.title} 🎶*_`);
      return await message.send(
        await getBuffer((await youtube(data.url, "video")).url), { caption: `_*${data.title}*_`, quoted: q }, 'video');
    };
  });

System({
    on: 'text',
    fromMe: isPrivate,
    dontAddCommandList: true,
    channel: true,
}, async (message) => {
    if (message.isBot || !message.quoted) return false;
    const list = message.reply_message.text;
    const num = message.body.trim();
    if (!list?.includes('*YouTube Search') || !/^\d+$/.test(num)) return false;
    const line = list.split('\n').find((l) => l.startsWith(`*${num}.* `));
    if (!line) return false;
    const title = line.replace(`*${num}.* `, '');
    const yt = (await yts(title))?.[0];
    if (!yt) return await message.reply("No YouTube videos found");
    const txt = `*_${yt.title.replace(/[*_]/g, '')}_*\n\n\n\`\`\`1.⬢\`\`\` *audio*\n\`\`\`2.⬢\`\`\` *video*\n\n_*Send a number as a reply to download*_`;
    return await message.reply({ url: yt.image || yt.thumbnail }, { caption: txt }, 'image');
});

System({
    pattern: 'yts',
    fromMe: isPrivate,
    desc: "yt search",
    type: "search",
    channel: true,
}, async (message, match) => {
    if (!match) return await message.reply('Please provide an *Query or Url*');    
    if (isUrl(match)) {
        let matchUrl = (await extractUrlsFromText(match))[0];
        const yt = await YtInfo(matchUrl);
        return await message.reply({ url: yt.thumbnail }, { caption: `*_${yt.title}_*\n\n\n\`\`\`1.⬢\`\`\` *audio*\n\`\`\`2.⬢\`\`\` *video*\n\n_*Send a number as a reply to download*_` }, 'image');
    } else {
        const result = (await yts(match))?.slice(0, 12);
        if (!result?.length) return await message.reply("No YouTube videos found");
        const list = result.map((u, i) => `*${i + 1}.* ${u.title.replace(/[*_`~⬢]/g, '')}`).join('\n\n');
        await message.send(`\n*YouTube Search :)*\n\n*Reply with a number to select !*\n\n\n\n${list}\n\n`);
    }
});
