/*------------------------------------------------------------------------------------------------------------------------------------------------------


Copyright (C) 2023 Loki - Xer.
Licensed under the  GPL-3.0 License;
you may not use this file except in compliance with the License.
Jarvis - Loki-Xer 


------------------------------------------------------------------------------------------------------------------------------------------------------*/

const { System, pstar } = require("../lib/");
const { extractUrlsFromText, getJson, isUrl } = require('./client/');

System({
	pattern: '(xnxx|xvd)',
	fromMe: true,
	nsfw: true,
  channel: true,
	type: "download",
	desc: "xnxx downloader",
}, async (message, match) => {
  match = match || message.reply_message.text;
  if(!match) return await message.reply("_*need a query*_");
  if(isUrl(match)) {
    await message.send('*Downloading..!*');
    let url = (await extractUrlsFromText(match))[0];
    await message.sendFromUrl(api + `download/xnxx?url=${encodeURIComponent(url)}`, { caption: "👅💦" });
  } else {
    let { result } = await getJson(api + `search/xnxx?q=${encodeURIComponent(match)}`);
    if(!result.length) return await message.reply("_*No results found*_");
    if (message.isChannel) {
      await message.send('*Downloading..!*');
      await message.sendFromUrl(api + `download/xnxx?url=${encodeURIComponent(result[0].link)}`, { caption: "👅💦" });
    }
    let values = result.sort(() => Math.random() - 0.5).slice(0, 5).map((v, i) => ({ displayText: `${i + 1}. ${v.title.slice(0, 90)}`, id: `xnxx ${v.link}` }));
    await message.send(`\nResults for: ${match}\n\n`, { values, onlyOnce: false, withPrefix: true, participates: [message.sender] }, "poll");
  };
});

System({
	pattern: '(pstar|pornstar)',
	fromMe: true,
	nsfw: true,
	type: "search",
	desc: "pornstar profile search",
}, async (message, match) => {
  let query = match || message.reply_message.text;
  let profileUrl = isUrl(query) ? query : null;
  if(!profileUrl) {
    let results = query ? await pstar.search(query) : await pstar.list();
    if(!results?.length) return await message.reply("_*No results found*_");
    if(results.length > 1) {
      let values = results.sort(() => Math.random() - 0.5).slice(0, 10).map(v => ({ displayText: `*${v.name}*\n*Age :* ${v.age ?? 'N/A'}\n*Country :* ${v.country ?? 'N/A'}`.slice(0, 100), id: `pstar ${v.url}` }));
      return await message.send(`\nResults for: ${query || 'Random picks'}\n\n`, { values, onlyOnce: false, withPrefix: true, participates: [message.sender] }, "poll");
    };
    profileUrl = results[0].url;
  };
  let profile = await pstar.profile(profileUrl);
  if(!profile?.name) return await message.reply("_*No results found*_");
  let { age, birthday, nationality, height, hair, eyes, status, years_active } = profile.stats || {};
  let caption = `*${profile.name.replace(/ age, height & measurements/i, '')}*\n\n*Age :* ${age || 'N/A'}\n*Birthday :* ${birthday || 'N/A'}\n*Nationality :* ${nationality || 'N/A'}\n*Height :* ${height || 'N/A'}\n*Hair :* ${hair || 'N/A'}\n*Eyes :* ${eyes || 'N/A'}\n*Status :* ${status || 'N/A'}\n*Active :* ${years_active || 'N/A'}\n\n${profile.url}`;
  if(profile.photo) return await message.send(profile.photo, { caption }, 'img');
  await message.send(caption);
});
