const ffmpeg = require('fluent-ffmpeg');
const sharp = require('sharp'); 
const fs = require('fs');
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const toSeconds = (value) => {
  const parts = String(value).trim().split(":").map(Number);
  if (parts.length > 3 || parts.some((n) => !Number.isFinite(n) || n < 0)) return NaN;
  return parts.reduce((acc, n) => acc * 60 + n, 0); // ss | mm:ss | hh:mm:ss
};

const probe = (file) =>
  new Promise((resolve, reject) =>
    ffmpeg.ffprobe(file, (err, data) => (err ? reject(err) : resolve(data)))
  );

async function trim(buff, startTrim, endTrim) {
  const start = toSeconds(startTrim);
  const end = toSeconds(endTrim);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    throw new Error("Invalid trim range");
  }

  const id = crypto.randomUUID();
  const input = path.join(os.tmpdir(), `${id}-in.bin`);
  const output = path.join(os.tmpdir(), `${id}-out.mp4`);

  try {
    await fs.promises.writeFile(input, buff);

    const info = await probe(input);
    const hasVideo = info.streams.some((s) => s.codec_type === "video");
    const duration = Number(info.format?.duration) || 0;
    if (duration && start >= duration) {
      throw new Error(`Start is past the end (media is ${duration.toFixed(1)}s)`);
    }

    const opts = ["-movflags", "+faststart", "-map_metadata", "-1"];
    if (hasVideo) {
      opts.push(
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-preset", "veryfast",
        // libx264 + yuv420p needs even width/height, odd sizes cause exit code 1
        "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2",
        "-c:a", "aac"
      );
    } else {
      opts.push("-vn", "-c:a", "aac"); // audio only: still returns an mp4 (m4a) buffer
    }

    await new Promise((resolve, reject) => {
      ffmpeg(input)
        .setStartTime(start)
        .setDuration(end - start)
        .outputOptions(opts)
        .output(output)
        .on("end", resolve)
        .on("error", (err, _out, stderr) => {
          // the real reason is in stderr, err.message is only "exited with code 1"
          const reason = String(stderr || "").trim().split("\n").slice(-3).join(" | ");
          reject(new Error(`${err.message}${reason ? " :: " + reason : ""}`));
        })
        .run();
    });

    return await fs.promises.readFile(output);
  } finally {
    await Promise.allSettled([fs.promises.unlink(input), fs.promises.unlink(output)]);
  }
}

async function audioCut(infile, start, end, filename) {
  const out = path.join(os.tmpdir(), `${filename || crypto.randomUUID()}.mp3`);
  try {
    await new Promise((resolve, reject) => {
      ffmpeg(infile)
        .setStartTime(start)
        .setDuration(end - start)
        .noVideo()
        .audioCodec("libmp3lame")
        .save(out)
        .on("end", resolve)
        .on("error", (e) => reject(new Error(e.message)));
    });
    return await fs.promises.readFile(out);
  } finally {
    await fs.promises.unlink(out).catch(() => {});
  }
}

module.exports = { trim, audioCut };


async function cropToCircle(input) {
  try {
    const image = sharp(input);
    const { width, height } = await image.metadata();
    const circleMask = Buffer.from(
      `<svg width="${width}" height="${height}">
         <circle cx="${width / 2}" cy="${height / 2}" r="${Math.min(width, height) / 2}" fill="white"/>
       </svg>`
    );

    const croppedImage = await image
      .composite([{ input: circleMask, blend: 'dest-in' }])
      .toFormat('webp', { quality: 50 })
      .toBuffer();

    return croppedImage;
  } catch (error) {
    console.error('Error cropping image to circle:', error);
    throw error;
  }
};

async function cropImage(mediaBuffer) {
  const image = sharp(mediaBuffer);
  const metadata = await image.metadata();

  const size = Math.min(metadata.width, metadata.height);
  const left = Math.floor((metadata.width - size) / 2);
  const top = Math.floor((metadata.height - size) / 2);

  const croppedBuffer = await image
    .extract({ left, top, width: size, height: size })
    .toBuffer();

  return croppedBuffer;
};


async function createRoundSticker(mediaBuffer) {
  const roundedSticker = await sharp(mediaBuffer)
    .resize(512, 512) 
    .composite([
      {
        input: Buffer.from(
          '<svg><circle cx="256" cy="256" r="256" fill="white" /></svg>' 
        ),
        blend: 'dest-in' 
      }
    ])
    .webp({ quality: 75 }) 
    .toBuffer();

  return roundedSticker;
};

module.exports = { 
  trim, 
  audioCut,
  cropImage,
  cropToCircle,
  createRoundSticker
};
