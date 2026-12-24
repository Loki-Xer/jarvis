/*------------------------------------------------------------------------------------------------------------------------------------------------------


Copyright (C) 2023 Loki - Xer.
Licensed under the  GPL-3.0 License;
you may not use this file except in compliance with the License.
Jarvis - Loki-Xer 


------------------------------------------------------------------------------------------------------------------------------------------------------*/

const { System, isPrivate, chatgpt, gemini } = require("../lib/");
const { elevenlabs, getElevenLabsVoices } = require("./client/");

System({
    pattern: "chatgpt",
    fromMe: isPrivate,
    channel: true,
    desc: "ai chatgpt",
    type: "ai"
}, async (m, match) => {
   match = match || m.reply_message?.text;
   if (match && m.quoted && match !== m.reply_message?.text) match += "\n" + m.reply_message.text;
   if (!match) return m.reply("_*need query !!*_\n_*eg: .chatgpt create a simple html page*_");
   const res = await chatgpt(match);
   return await m.send(res.response, { 
       contextInfo: { 
           forwardingScore: 1, 
           isForwarded: true, 
           forwardedNewsletterMessageInfo: { 
               newsletterJid: "120363197401188542@newsletter", 
               newsletterName: "chatgpt"
           }
       }
   });
});

System({
  pattern: 'gemini',
  fromMe: isPrivate,
  channel: true,
  desc: 'Chat with gemini ai',
  type: 'ai'
}, async (message, match) => {
    const types = ["imageMessage", "videoMessage", "stickerMessage", "documentMessage", "audioMessage"];
    const direct = types.includes(message.type);
    if (message.type === "albumMessage" || message.reply_message?.type === "albumMessage") return message.reply("*Reply to One image*");
    const hasMedia = direct || (message.quoted && types.includes(message.reply_message.type));
    match = match || message.reply_message.text;
    if (!match) return message.reply("_*Need Prompt !!*_\n_*eg: .gemini who is iron man?*_\n _Reply to an image, video, sticker or document and add a prompt_");
    const { buff, mime } = hasMedia ? await message.client.save(direct ? message : message.reply_message) : {};
    if (hasMedia && !(/^(image|video|audio)\//.test(mime) || mime === "application/pdf" || mime.startsWith("text/"))) return message.reply("_Unsupported file. Use image, video, sticker, audio, PDF or text file_");
    const res = await gemini(match, hasMedia ? [{ buff, mime }] : []);
    return message.send(res.text, { 
        contextInfo: { 
            forwardingScore: 1, 
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
                newsletterJid: "120363197401188542@newsletter",
                newsletterName: "ɢᴇᴍɪɴɪ ᴀɪ"
            }
        }
    });
});

System({
  pattern: "aitts",
  fromMe: isPrivate,
  channel: true,
  desc: "generate ai voices",
  type: "ai"
}, async (message, match) => {
  if (match === "list") {
    const names = Object.keys(await getElevenLabsVoices());
    if (!names.length) return await message.send("_*no voices found, check your api key*_");
    const list = names.map((name, i) => ` ${i + 1} _${name}_`).join("\n");
    return await message.send(` *List of Aitts*\n\n${list}\n`);
  };
  if (!match) return await message.send(`*_need voice id and text_*\n_example_\n\n_*aitts* hey vroh its a test,adam_\n_*aitts list*_`);
  const stream = await elevenlabs(match);
  if (!stream) return await message.send(`_*please upgrade your api key*_\n_get key from http://docs.elevenlabs.io/api-reference/quick-start/introduction_\n_example_\n\nsetvar ELEVENLABS: your key\n_or update your config.js manually_`);
  return await message.send({ stream }, { mimetype: "audio/mpeg" }, "audio");
});