const sharp = require('sharp');
const ffmpeg = require('fluent-ffmpeg');
const zlib = require('zlib');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const imageExt = ["jpg", "jpeg", "png", "webp", "gif", "bmp", "tiff", "tif", "ico"];
const videoExt = ["mp4", "m4v", "mov", "mkv", "3gp", "webm"];
const archiveExt = ["zip", "docx", "xlsx", "pptx", "odt", "ods", "odp", "epub", "jar", "apk"];
const textExt = ["json", "css", "js", "jsx", "ts", "tsx", "html", "htm", "svg", "xml", "md", "txt", "csv", "yaml", "yml", "toml", "ini", "cfg", "conf", "log", "sql", "sh", "bat", "ps1", "py", "rb", "php", "java", "c", "cpp", "h", "go", "rs", "swift", "kt"];

const mimeTypes = {
  webp: "image/webp",
  mp4: "video/mp4",
  m4v: "video/x-m4v",
  mov: "video/quicktime",
  mkv: "video/x-matroska",
  "3gp": "video/3gpp",
  webm: "video/webm",
  pdf: "application/pdf",
  zip: "application/zip",
  json: "application/json",
  css: "text/css",
  js: "text/javascript",
  html: "text/html",
  svg: "image/svg+xml",
  xml: "application/xml",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation"
};

const getExt = (name) => path.extname(name || "").slice(1).toLowerCase();

const getType = (name) => {
  const ext = getExt(name);
  if (imageExt.includes(ext)) return "image";
  if (videoExt.includes(ext)) return "video";
  if (textExt.includes(ext)) return "text";
  if (archiveExt.includes(ext)) return "archive";
  if (ext === "pdf") return "pdf";
  return "unsupported";
};

const formatSize = (bytes) => {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), 3);
  return `${parseFloat((bytes / 1024 ** i).toFixed(1))} ${units[i]}`;
};

function minifyText(text, ext) {
  const html = (t) => t.replace(/<!--[\s\S]*?-->/g, "").replace(/>\s+</g, "><").replace(/\s+/g, " ").trim();
  switch (ext) {
    case "json":
      try { return JSON.stringify(JSON.parse(text)); } catch { return text; }
    case "css":
      return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/\s*([{}:;,>~+])\s*/g, "$1").replace(/;}/g, "}").trim();
    case "js": case "jsx": case "ts": case "tsx":
      return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1").replace(/\s+/g, " ").replace(/\s*([{}();,=<>!&|+\-*/?:])\s*/g, "$1").trim();
    case "html": case "htm":
      return html(text);
    case "svg": case "xml":
      return html(text.replace(/<\?xml[^?]*\?>/g, ""));
    default:
      return text.replace(/\s+/g, " ").trim();
  }
};

// blanks the pdf info strings in place, same length so the xref offsets stay valid
async function compressPdf(buffer) {
  const data = buffer.toString("latin1").replace(
    /\/(Title|Author|Subject|Keywords|Creator|Producer)\s*\(((?:\\.|[^\\)])*)\)/g,
    (_, key, value) => `/${key}(${" ".repeat(value.length)})`
  );
  return Buffer.from(data, "latin1");
};

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

const crc32 = (buf) => {
  if (zlib.crc32) return zlib.crc32(buf);
  let c = ~0;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return ~c >>> 0;
};

function readZip(buffer) {
  let end = buffer.length - 22;
  while (end >= 0 && buffer.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error("Not a zip file");
  const count = buffer.readUInt16LE(end + 10);
  let pos = buffer.readUInt32LE(end + 16);
  const files = [];
  for (let i = 0; i < count; i++) {
    const method = buffer.readUInt16LE(pos + 10);
    const size = buffer.readUInt32LE(pos + 20);
    const nameLen = buffer.readUInt16LE(pos + 28);
    const extraLen = buffer.readUInt16LE(pos + 30);
    const commentLen = buffer.readUInt16LE(pos + 32);
    const offset = buffer.readUInt32LE(pos + 42);
    const name = buffer.toString("utf8", pos + 46, pos + 46 + nameLen);
    const start = offset + 30 + buffer.readUInt16LE(offset + 26) + buffer.readUInt16LE(offset + 28);
    const raw = buffer.subarray(start, start + size);
    files.push({ name, data: method === 8 ? zlib.inflateRawSync(raw) : raw });
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return files;
};

function writeZip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name, "utf8");
    const deflated = file.name.endsWith("/") ? Buffer.alloc(0) : zlib.deflateRawSync(file.data, { level: 9 });
    const useDeflate = deflated.length > 0 && deflated.length < file.data.length;
    const body = useDeflate ? deflated : file.data;
    const method = useDeflate ? 8 : 0;
    const crc = crc32(file.data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(0x0021, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(file.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    locals.push(local, name, body);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(0x0021, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(file.data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);

    offset += 30 + name.length + body.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
};

async function compressArchive(buffer) {
  try {
    const out = writeZip(readZip(buffer));
    return out.length < buffer.length ? out : buffer;
  } catch {
    return buffer;
  }
};

// re-encodes the video in the same container, quality 1-100 (higher = better quality)
async function compressVideo(buffer, ext, quality = 80) {
  const crf = 51 - Math.round(quality * 0.3);
  const id = crypto.randomUUID();
  const input = path.join(os.tmpdir(), `${id}-in.${ext}`);
  const output = path.join(os.tmpdir(), `${id}-out.${ext}`);
  const codec = ext === "webm"
    ? ["-c:v libvpx-vp9", `-crf ${crf + 4}`, "-b:v 0", "-deadline realtime", "-cpu-used 5", "-c:a libopus", "-b:a 96k"]
    : ["-c:v libx264", `-crf ${crf}`, "-preset veryfast", "-pix_fmt yuv420p", "-c:a aac", "-b:a 96k", "-movflags +faststart"];

  try {
    await fs.promises.writeFile(input, buffer);
    await new Promise((resolve, reject) => {
      ffmpeg(input)
        .outputOptions([...codec, "-vf scale=trunc(iw/2)*2:trunc(ih/2)*2"])
        .output(output)
        .on("end", resolve)
        .on("error", reject)
        .run();
    });
    const result = await fs.promises.readFile(output);
    return result.length < buffer.length ? result : buffer;
  } finally {
    await Promise.allSettled([fs.promises.unlink(input), fs.promises.unlink(output)]);
  }
};

async function compress(buffer, filename, quality = 80) {
  const type = getType(filename);
  if (type === "unsupported") throw new Error("Unsupported format");
  quality = Math.min(100, Math.max(1, parseInt(quality) || 80));
  let ext = getExt(filename);
  let result;

  if (type === "image") {
    result = await sharp(buffer).webp({ quality }).toBuffer();
    ext = "webp";
  } else if (type === "video") {
    result = await compressVideo(buffer, ext, quality);
  } else if (type === "pdf") {
    result = await compressPdf(buffer);
  } else if (type === "archive") {
    result = await compressArchive(buffer);
  } else {
    result = Buffer.from(minifyText(buffer.toString("utf8"), ext));
  }

  return {
    buffer: result,
    type,
    fileName: `${path.basename(filename, path.extname(filename))}-compressed.${ext}`,
    mimetype: mimeTypes[ext] || "application/octet-stream",
    before: formatSize(buffer.length),
    after: formatSize(result.length),
    saved: buffer.length ? Math.round((1 - result.length / buffer.length) * 100) : 0
  };
};

module.exports = { compress, getType };
