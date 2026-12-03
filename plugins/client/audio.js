const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const tmp = (ext) =>
  path.join(os.tmpdir(), `${crypto.randomBytes(8).toString('hex')}.${ext}`);

function toPath(input, ext) {
  if (Buffer.isBuffer(input)) {
    const p = tmp(ext);
    fs.writeFileSync(p, input);
    return { file: p, temp: true };
  }
  return { file: input, temp: false };
}

const cleanup = (...items) =>
  items.forEach(i => i.temp && fs.existsSync(i.file) && fs.unlinkSync(i.file));

const readAndDelete = (file) => {
  const buf = fs.readFileSync(file);
  fs.unlinkSync(file);
  return buf;
};

const getDuration = (file) =>
  new Promise((resolve, reject) => {
    ffmpeg.ffprobe(file, (err, data) => {
      if (err) return reject(err);
      resolve(data.format.duration);
    });
  });


async function addAudio(media, audio, type = 'video') {
  const isImage = type === 'image';
  const med = toPath(media, isImage ? 'jpg' : 'mp4');
  const aud = toPath(audio, 'mp3');
  const output = tmp('mp4');

  let duration;
  try {
    duration = await getDuration(aud.file);
  } catch (e) {
    cleanup(med, aud);
    throw e;
  }

  return new Promise((resolve, reject) => {
    const cmd = ffmpeg()
      .input(med.file)
      .inputOptions(isImage ? ['-loop 1'] : ['-stream_loop -1'])
      .input(aud.file)
      .videoCodec('libx264')
      .audioCodec('aac')
      .outputOptions([
        '-map 0:v:0',
        '-map 1:a:0',
        '-pix_fmt yuv420p',
        '-preset veryfast',
        '-vf scale=trunc(iw/2)*2:trunc(ih/2)*2',
        ...(isImage ? ['-tune stillimage'] : []),
        `-t ${duration}`
      ]);

    cmd
      .on('end', () => {
        cleanup(med, aud);
        resolve(readAndDelete(output));
      })
      .on('error', (e) => {
        cleanup(med, aud);
        if (fs.existsSync(output)) fs.unlinkSync(output);
        reject(e);
      })
      .save(output);
  });
}

module.exports = { addAudio };
