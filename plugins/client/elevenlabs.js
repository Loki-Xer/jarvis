const axios = require("axios");
const { ELEVENLABS } = require("../../config");

const BASE = "https://api.elevenlabs.io";
let elevenLabsVoiceCache = null;

async function getElevenLabsVoices() {
  if (elevenLabsVoiceCache) return elevenLabsVoiceCache;
  const { data } = await axios.get(`${BASE}/v2/voices`, {
    headers: { "xi-api-key": ELEVENLABS },
    params: { page_size: 100 },
  });
  elevenLabsVoiceCache = {};
  for (const v of data.voices) {
    const key = v.name.split(/[\s-]/)[0].toLowerCase();
    elevenLabsVoiceCache[key] = v.voice_id;
  }
  return elevenLabsVoiceCache;
}

async function elevenlabs(match) {
  try {
    if (!ELEVENLABS || !match) return false;

    const parts = match.split(/[|,;]/);
    const text = parts[0]?.trim();
    const voiceKey = parts[1]?.toLowerCase().trim() || "adam";
    if (!text) return false;

    const voices = await getElevenLabsVoices();
    const voiceId = voices[voiceKey] || (voiceKey.length > 15 ? parts[1].trim() : null);
    if (!voiceId) return false;

    const response = await axios({
      method: "POST",
      url: `${BASE}/v1/text-to-speech/${voiceId}/stream`,
      data: {
        text,
        model_id: "eleven_multilingual_v2",
        voice_settings: { stability: 0.5, similarity_boost: 0.5 },
      },
      headers: {
        Accept: "audio/mpeg",
        "xi-api-key": ELEVENLABS,
        "Content-Type": "application/json",
      },
      responseType: "stream",
    });

    return response.data || false;
  } catch (error) {
    elevenLabsVoiceCache = null;
    return false;
  }
}

module.exports = { elevenlabs, getElevenLabsVoices };
