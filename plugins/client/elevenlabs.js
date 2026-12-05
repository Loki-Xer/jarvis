const axios = require("axios");
const { ELEVENLABS } = require("../../config");

const BASE = "https://api.elevenlabs.io";
let voiceCache = null;

async function getVoices() {
  if (voiceCache) return voiceCache;
  const { data } = await axios.get(`${BASE}/v2/voices`, {
    headers: { "xi-api-key": ELEVENLABS },
    params: { page_size: 100 },
  });
  voiceCache = {};
  for (const v of data.voices) {
    const key = v.name.split(/[\s-]/)[0].toLowerCase();
    voiceCache[key] = v.voice_id;
  }
  return voiceCache;
}

async function elevenlabs(match) {
  try {
    if (!ELEVENLABS || !match) return false;

    const parts = match.split(/[|,;]/);
    const text = parts[0]?.trim();
    const voiceKey = parts[1]?.toLowerCase().trim() || "adam";
    if (!text) return false;

    const voices = await getVoices();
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
    voiceCache = null; // retry the voice list next time
    return false;
  }
}

module.exports = { elevenlabs };
