var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// entry.js
import { createWriteStream } from "node:fs";

// dist/manager.js
import { EventEmitter as EventEmitter5 } from "node:events";

// dist/baileys-host.js
import { Buffer as Buffer2 } from "node:buffer";
import { assertMeId, decodeBinaryNode, DEF_TAG_PREFIX, encodeBinaryNode, encodeSignedDeviceIdentity, isHostedLidUser, isHostedPnUser, isLidUser, isPnUser, issueTcTokenIfNeeded, jidDecode, jidEncode, jidNormalizedUser, readTcToken, transferDevice } from "baileys";
function createVoipHost(sock, dialRelay) {
  const { authState, signalRepository, ws } = sock;
  const { lidMapping } = signalRepository;
  const userDevices = async (users) => {
    if (!users.length)
      return [];
    const devices = await sock.getUSyncDevices(users.map((user) => jidNormalizedUser(user)), true, false);
    return [
      ...new Set(devices.map(({ jid }) => jid).filter((jid) => !isHostedPnUser(jid) && !isHostedLidUser(jid) && jidDecode(jid)?.device !== 99))
    ];
  };
  const encryptForDevices = async (devices, plaintext, policy = "skipUnverifiablePrekeys") => {
    const requireAll = policy === "requireAll";
    assertMeId(authState.creds);
    const ringDevices = [...new Set(devices)];
    if (!ringDevices.length)
      throw new Error("No devices to key");
    await sock.assertSessions(ringDevices);
    const account = authState.creds.account;
    const deviceKeys = [];
    let requiresIdentity = false;
    for (const jid of ringDevices) {
      try {
        const { type, ciphertext } = await signalRepository.encryptMessage({ jid, data: Buffer2.from(plaintext) });
        if (type === "pkmsg") {
          requiresIdentity = true;
          if (!account)
            throw new Error("Missing call device identity");
        }
        deviceKeys.push({ jid, type, ciphertext });
      } catch (err) {
        if (requireAll)
          throw err;
        sock.onUnexpectedError(err instanceof Error ? err : new Error(String(err)), "encrypting a call key");
      }
    }
    if (!deviceKeys.length) {
      throw new Error(requiresIdentity && !account ? "Missing call device identity" : "No devices could be keyed");
    }
    return {
      deviceKeys,
      ringDevices,
      ...requiresIdentity && account ? { deviceIdentity: encodeSignedDeviceIdentity(account, true) } : {}
    };
  };
  return {
    ownLid: () => authState.creds.me?.lid,
    ownPn: () => authState.creds.me?.id,
    isConnected: () => sock.getStatus() === "open" && ws.isOpen,
    generateRequestId: () => sock.generateMessageTag(),
    async namespaceAlias(jid) {
      if (isHostedLidUser(jid)) {
        const lid2 = jidDecode(jid);
        const pn2 = lid2 && await lidMapping.getPNForLID(jidEncode(lid2.user, "lid"));
        const user = jidDecode(pn2 || void 0)?.user;
        return user ? transferDevice(jid, jidEncode(user, "hosted")) : void 0;
      }
      if (isLidUser(jid)) {
        return await lidMapping.getPNForLID(jid) ?? void 0;
      }
      const pn = isHostedPnUser(jid) ? jid : jidNormalizedUser(jid);
      const lid = await lidMapping.getLIDForPN(pn);
      return lid ? transferDevice(jid, lid) : void 0;
    },
    async learnIdentity(lid, pn, _offline, hasUsername) {
      if (hasUsername)
        return;
      const lidAddress = jidDecode(lid);
      const pnAddress = jidDecode(pn);
      if (!lidAddress?.user || !pnAddress?.user || !isLidUser(lid) && !isHostedLidUser(lid) || !isPnUser(jidNormalizedUser(pn)) && !isHostedPnUser(pn)) {
        return;
      }
      const lidUser = jidEncode(lidAddress.user, "lid");
      const pnUser = jidEncode(pnAddress.user, "s.whatsapp.net");
      await lidMapping.storeLIDPNMappings([{ lid: lidUser, pn: pnUser }]);
      await signalRepository.migrateSession(transferDevice(pn, isHostedPnUser(pn) ? pn : pnUser), lidUser);
    },
    async resolvePeer(jid) {
      const user = jidNormalizedUser(jid);
      if (isLidUser(user))
        return user;
      if (!isPnUser(user))
        throw new Error("Expected a PN or LID call peer");
      let lid = await lidMapping.getLIDForPN(user);
      if (!lid) {
        await sock.getUSyncDevices([user], false, false);
        lid = await lidMapping.getLIDForPN(user);
      }
      if (!lid)
        throw new Error("No known LID for the call peer");
      return jidNormalizedUser(lid);
    },
    async prepareKeys(peer, plaintext) {
      const ringDevices = await userDevices([peer]);
      if (!ringDevices.length)
        throw new Error("No callable devices for the peer");
      return encryptForDevices(ringDevices, plaintext);
    },
    userDevices,
    async groupParticipants(group) {
      const { participants } = await sock.groupMetadata(group);
      return [...new Set(participants.map(({ id }) => jidNormalizedUser(id)))];
    },
    encryptForDevices,
    decrypt: (jid, type, ciphertext) => signalRepository.decryptMessage({ jid, type, ciphertext: Buffer2.from(ciphertext) }),
    readToken: (jid) => readTcToken(sock, jid),
    issueToken: (jid) => issueTcTokenIfNeeded(sock, jid),
    async sendNode(bytes) {
      await sock.sendNode(await decodeBinaryNode(Buffer2.from(bytes)));
    },
    watchAck(id) {
      const event = DEF_TAG_PREFIX + id;
      if (ws.listenerCount(event))
        throw new Error("Duplicate call request ID");
      let fail;
      const promise = new Promise((resolve, reject) => {
        const cleanup = () => {
          ws.off(event, onResponse);
          sock.ev.off("connection.update", onConnectionUpdate);
        };
        const onResponse = (node) => {
          if (node.tag !== "ack" && node.tag !== "receipt" && node.tag !== "iq")
            return;
          try {
            const encoded = encodeBinaryNode(node);
            cleanup();
            resolve(encoded);
          } catch (err) {
            cleanup();
            reject(err);
          }
        };
        const onConnectionUpdate = ({ connection, lastDisconnect }) => {
          if (connection === "close")
            fail(lastDisconnect?.error ?? new Error("Socket disconnected"));
        };
        fail = (error) => {
          cleanup();
          reject(error);
        };
        ws.on(event, onResponse);
        sock.ev.on("connection.update", onConnectionUpdate);
      });
      void promise.catch(() => {
      });
      return { promise, cancel: () => fail(new Error("Call ack cancelled")) };
    },
    dialRelay
  };
}
var installedHandlers = /* @__PURE__ */ new WeakMap();
function tapCallStanzas(sock, onNode) {
  const report = (err) => sock.onUnexpectedError(err instanceof Error ? err : new Error(String(err)), "forwarding a call stanza");
  const hookable = sock;
  if (hookable.setCallStanzaHandler) {
    const handler = async (node) => {
      try {
        return { ack: await onNode(encodeBinaryNode(node)) === "handled" ? "handled" : "baileys" };
      } catch (err) {
        report(err);
        return { ack: "baileys" };
      }
    };
    hookable.setCallStanzaHandler(handler);
    installedHandlers.set(sock, handler);
    return () => {
      if (installedHandlers.get(sock) !== handler)
        return;
      installedHandlers.delete(sock);
      hookable.setCallStanzaHandler?.(void 0);
    };
  }
  const listener = (node) => {
    try {
      const result = onNode(encodeBinaryNode(node));
      if (result instanceof Promise)
        result.catch(report);
    } catch (err) {
      report(err);
    }
  };
  sock.ws.on("CB:call", listener);
  return () => sock.ws.off("CB:call", listener);
}

// dist/call.js
import { EventEmitter as EventEmitter4 } from "node:events";

// dist/receiver.js
import { EventEmitter as EventEmitter2 } from "node:events";
import { Readable as Readable2 } from "node:stream";

// dist/audio.js
var SAMPLE_RATE = 16e3;
var FRAME_SAMPLES = 960;
var FRAME_MS = 60;
var FRAME_BYTES = FRAME_SAMPLES * 2;
function frameLevel(frame) {
  let sum = 0;
  for (const sample of frame)
    sum += sample * sample;
  return Math.sqrt(sum / Math.max(1, frame.length)) / 32768;
}
var FrameSplitter = class {
  pending = Buffer.alloc(0);
  push(chunk) {
    this.pending = this.pending.length ? Buffer.concat([this.pending, chunk]) : chunk;
    const frames = [];
    while (this.pending.length >= FRAME_BYTES) {
      const bytes = this.pending.subarray(0, FRAME_BYTES);
      const frame = new Int16Array(FRAME_SAMPLES);
      for (let i = 0; i < FRAME_SAMPLES; i++)
        frame[i] = bytes.readInt16LE(i * 2);
      frames.push(frame);
      this.pending = this.pending.subarray(FRAME_BYTES);
    }
    return frames;
  }
  /** The remainder, zero-padded to a full frame, or undefined when not even one sample is left. */
  flush() {
    if (this.pending.length < 2) {
      this.pending = Buffer.alloc(0);
      return void 0;
    }
    const frame = new Int16Array(FRAME_SAMPLES);
    for (let i = 0; i + 1 < this.pending.length; i += 2)
      frame[i / 2] = this.pending.readInt16LE(i);
    this.pending = Buffer.alloc(0);
    return frame;
  }
};
function frameToBuffer(frame) {
  const out = Buffer.alloc(frame.length * 2);
  for (let i = 0; i < frame.length; i++)
    out.writeInt16LE(frame[i], i * 2);
  return out;
}

// dist/video-receiver.js
import { EventEmitter } from "node:events";
import { Readable } from "node:stream";
var KEYFRAME_REQUEST_INTERVAL_MS = 1e3;
var MAX_BUFFERED_BYTES = 4 * 1024 * 1024;
var VideoReceiver = class extends EventEmitter {
  options;
  streams = /* @__PURE__ */ new Map();
  lastKeyframeRequest = /* @__PURE__ */ new Map();
  closed = false;
  constructor(options = {}) {
    super();
    this.options = options;
  }
  /**
   * Annex-B video from `jid`, a user or device jid. The stream ends when the call ends; destroy it
   * to unsubscribe.
   */
  subscribe(jid, options = {}) {
    const stream = new Readable({ read() {
    } });
    if (this.closed) {
      stream.push(null);
      return stream;
    }
    const waitForKeyframe = options.waitForKeyframe ?? true;
    const entry = { stream, started: !waitForKeyframe };
    const set = this.streams.get(jid) ?? /* @__PURE__ */ new Set();
    set.add(entry);
    this.streams.set(jid, set);
    stream.once("close", () => {
      set.delete(entry);
      if (!set.size && this.streams.get(jid) === set)
        this.streams.delete(jid);
    });
    if (waitForKeyframe)
      this.askForKeyframe(jid, true);
    return stream;
  }
  /** Alias of `subscribe`. */
  video(jid, options) {
    return this.subscribe(jid, options);
  }
  /** @internal One access unit from the engine. */
  frame(frame) {
    if (this.closed)
      return;
    this.emit("frame", frame);
    const keys = frame.device === frame.sender ? [frame.sender] : [frame.sender, frame.device];
    for (const jid of keys) {
      const subscribers = this.streams.get(jid);
      if (!subscribers)
        continue;
      for (const entry of subscribers) {
        if (!entry.started) {
          if (!frame.keyframe) {
            this.askForKeyframe(jid, false);
            continue;
          }
          entry.started = true;
        }
        if (entry.stream.readableLength >= MAX_BUFFERED_BYTES) {
          entry.started = false;
          this.askForKeyframe(jid, false);
          continue;
        }
        entry.stream.push(Buffer.from(frame.data));
      }
    }
  }
  /** @internal The call ended. */
  close() {
    this.closed = true;
    for (const set of this.streams.values()) {
      for (const entry of set)
        entry.stream.push(null);
    }
    this.streams.clear();
  }
  askForKeyframe(jid, force) {
    const now = performance.now();
    const last = this.lastKeyframeRequest.get(jid);
    if (!force && last !== void 0 && now - last < KEYFRAME_REQUEST_INTERVAL_MS)
      return;
    this.lastKeyframeRequest.set(jid, now);
    this.options.requestKeyframe?.(jid);
  }
};

// dist/receiver.js
var SPEAKING_LEVEL = 0.01;
var SPEAKING_HANGOVER_MS = 300;
var MAX_BUFFERED_BYTES2 = 1e4 / FRAME_MS * FRAME_BYTES;
var FEED = /* @__PURE__ */ Symbol("feed");
var SpeakingMap = class extends EventEmitter2 {
  /** jid -> time of the last loud frame. */
  users = /* @__PURE__ */ new Map();
};
var CallReceiver = class {
  peer;
  videoReceiver;
  speaking = new SpeakingMap();
  streams = /* @__PURE__ */ new Map();
  lastLoud = 0;
  closed = false;
  constructor(peer, videoReceiver = new VideoReceiver()) {
    this.peer = peer;
    this.videoReceiver = videoReceiver;
  }
  /**
   * Annex-B H.264 from `jid` (a user or device jid; `call.peer` in a 1:1 call), starting on a
   * keyframe. Pipe it into `createVideoFileWriter` or FFmpeg. Ends with the call.
   */
  video(jid = this.peer(), options) {
    return this.videoReceiver.subscribe(jid, options);
  }
  /**
   * PCM (s16le, mono, 16 kHz) from `jid`, or without one the call's audio, which stays attached when
   * `call.peer` changes from the user to the device that answered. The stream ends when the call
   * ends, or after `end.durationMs` of silence with `{ behavior: 'afterSilence' }`.
   */
  subscribe(jid, options = {}) {
    const stream = new Readable2({ read() {
    } });
    if (this.closed) {
      stream.push(null);
      return stream;
    }
    const key = jid ?? FEED;
    const entry = { stream, end: options.end ?? { behavior: "manual" }, silentMs: 0 };
    const set = this.streams.get(key) ?? /* @__PURE__ */ new Set();
    set.add(entry);
    this.streams.set(key, set);
    stream.once("close", () => set.delete(entry));
    return stream;
  }
  /** @internal One decoded frame from the peer. */
  frame(frame) {
    if (this.closed)
      return;
    const jid = this.peer();
    const now = performance.now();
    const loud = frameLevel(frame) >= SPEAKING_LEVEL;
    if (loud) {
      if (!this.speaking.users.has(jid)) {
        this.speaking.users.set(jid, now);
        this.speaking.emit("start", jid);
      }
      this.speaking.users.set(jid, now);
      this.lastLoud = now;
    } else if (this.speaking.users.has(jid) && now - this.lastLoud >= SPEAKING_HANGOVER_MS) {
      this.speaking.users.delete(jid);
      this.speaking.emit("end", jid);
    }
    const frameMs = frame.length * 1e3 / SAMPLE_RATE;
    let bytes;
    for (const subscribers of [this.streams.get(FEED), this.streams.get(jid)]) {
      if (!subscribers)
        continue;
      for (const entry of subscribers) {
        entry.silentMs = loud ? 0 : entry.silentMs + frameMs;
        if (entry.end.behavior === "afterSilence" && entry.silentMs >= entry.end.durationMs) {
          entry.stream.push(null);
          subscribers.delete(entry);
          continue;
        }
        if (entry.stream.readableLength >= MAX_BUFFERED_BYTES2)
          continue;
        bytes ??= frameToBuffer(frame);
        entry.stream.push(bytes);
      }
    }
  }
  /** @internal The call ended. */
  close() {
    this.closed = true;
    for (const set of this.streams.values()) {
      for (const entry of set)
        entry.stream.push(null);
    }
    this.streams.clear();
    for (const jid of [...this.speaking.users.keys()]) {
      this.speaking.users.delete(jid);
      this.speaking.emit("end", jid);
    }
  }
};

// dist/video-player.js
import { EventEmitter as EventEmitter3 } from "node:events";

// dist/video.js
import { spawn } from "node:child_process";
import { createReadStream } from "node:fs";
import { PassThrough } from "node:stream";

// dist/annexb.js
var NalUnitType;
(function(NalUnitType2) {
  NalUnitType2[NalUnitType2["Slice"] = 1] = "Slice";
  NalUnitType2[NalUnitType2["SliceDataA"] = 2] = "SliceDataA";
  NalUnitType2[NalUnitType2["SliceDataB"] = 3] = "SliceDataB";
  NalUnitType2[NalUnitType2["SliceDataC"] = 4] = "SliceDataC";
  NalUnitType2[NalUnitType2["Idr"] = 5] = "Idr";
  NalUnitType2[NalUnitType2["Sei"] = 6] = "Sei";
  NalUnitType2[NalUnitType2["Sps"] = 7] = "Sps";
  NalUnitType2[NalUnitType2["Pps"] = 8] = "Pps";
  NalUnitType2[NalUnitType2["AccessUnitDelimiter"] = 9] = "AccessUnitDelimiter";
  NalUnitType2[NalUnitType2["EndOfSequence"] = 10] = "EndOfSequence";
  NalUnitType2[NalUnitType2["EndOfStream"] = 11] = "EndOfStream";
  NalUnitType2[NalUnitType2["Filler"] = 12] = "Filler";
})(NalUnitType || (NalUnitType = {}));
var START_CODE = Buffer.from([0, 0, 1]);
var LONG_START_CODE = Buffer.from([0, 0, 0, 1]);
function nalType(nal) {
  return (nal[0] ?? 0) & 31;
}
function isVcl(type) {
  return type >= NalUnitType.Slice && type <= NalUnitType.Idr;
}
function isFirstSlice(nal) {
  return nal.length > 1 && (nal[1] & 128) !== 0;
}
function trimTrailingZeros(data) {
  let end = data.length;
  while (end > 0 && data[end - 1] === 0)
    end--;
  return end === data.length ? data : data.subarray(0, end);
}
function splitNalUnits(data) {
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  const nals = [];
  let start = buffer.indexOf(START_CODE);
  while (start !== -1) {
    const payload = start + 3;
    const next = buffer.indexOf(START_CODE, payload);
    const nal = trimTrailingZeros(buffer.subarray(payload, next === -1 ? buffer.length : next));
    if (nal.length)
      nals.push(nal);
    start = next;
  }
  return nals;
}
function joinNalUnits(nals) {
  const parts = [];
  for (const nal of nals)
    parts.push(LONG_START_CODE, nal);
  return Buffer.concat(parts);
}
var AnnexBSplitter = class {
  pending = Buffer.alloc(0);
  /** Offset of the current NAL's payload in `pending`, or -1 before the first start code. */
  nalStart = -1;
  scanFrom = 0;
  current = [];
  currentHasSlice = false;
  sps;
  pps;
  repeatParameterSets;
  constructor(options = {}) {
    this.repeatParameterSets = options.repeatParameterSets ?? true;
  }
  /** Feeds bytes and returns the access units completed by them. */
  push(chunk) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength);
    this.pending = this.pending.length ? Buffer.concat([this.pending, bytes]) : bytes;
    const out = [];
    for (; ; ) {
      const code = this.pending.indexOf(START_CODE, this.scanFrom);
      if (code === -1)
        break;
      if (this.nalStart !== -1) {
        const nal = trimTrailingZeros(this.pending.subarray(this.nalStart, code));
        if (nal.length)
          this.nal(Buffer.from(nal), out);
      }
      this.nalStart = code + 3;
      this.scanFrom = this.nalStart;
    }
    if (this.nalStart !== -1 && this.startsAccessUnit(this.pending.subarray(this.nalStart, this.nalStart + 2))) {
      this.emit(out);
    }
    const keepFrom = this.nalStart === -1 ? Math.max(0, this.pending.length - 2) : this.nalStart;
    this.pending = this.pending.subarray(keepFrom);
    if (this.nalStart !== -1)
      this.nalStart = 0;
    this.scanFrom = Math.max(0, this.pending.length - 2);
    return out;
  }
  /** Ends the stream: returns the last NAL's access unit, if any, and resets the splitter. */
  flush() {
    const out = [];
    if (this.nalStart !== -1) {
      const nal = trimTrailingZeros(this.pending.subarray(this.nalStart));
      if (nal.length)
        this.nal(Buffer.from(nal), out);
    }
    this.emit(out);
    this.pending = Buffer.alloc(0);
    this.nalStart = -1;
    this.scanFrom = 0;
    this.sps = void 0;
    this.pps = void 0;
    return out;
  }
  /**
   * Whether a NAL whose first bytes are `head` begins a new access unit after the current one. A
   * slice needs two bytes to tell; with fewer it is undecided.
   */
  startsAccessUnit(head) {
    if (!this.currentHasSlice || !head.length)
      return false;
    const type = nalType(head);
    if (type === NalUnitType.Slice || type === NalUnitType.SliceDataA || type === NalUnitType.Idr) {
      return head.length > 1 ? isFirstSlice(head) : void 0;
    }
    return type === NalUnitType.AccessUnitDelimiter || type === NalUnitType.Sps || type === NalUnitType.Pps || type === NalUnitType.Sei || type >= 14 && type <= 18;
  }
  nal(nal, out) {
    const type = nalType(nal);
    if (this.startsAccessUnit(nal))
      this.emit(out);
    if (type === NalUnitType.Sps)
      this.sps = nal;
    else if (type === NalUnitType.Pps)
      this.pps = nal;
    if (isVcl(type))
      this.currentHasSlice = true;
    this.current.push(nal);
  }
  emit(out) {
    if (!this.current.length)
      return;
    let nals = this.current;
    this.current = [];
    this.currentHasSlice = false;
    const types = nals.map(nalType);
    const keyframe = types.includes(NalUnitType.Idr);
    if (keyframe && this.repeatParameterSets && this.sps && this.pps) {
      const missing = [];
      if (!types.includes(NalUnitType.Sps))
        missing.push(this.sps);
      if (!types.includes(NalUnitType.Pps))
        missing.push(this.pps);
      if (missing.length) {
        const at = types[0] === NalUnitType.AccessUnitDelimiter ? 1 : 0;
        nals = [...nals.slice(0, at), ...missing, ...nals.slice(at)];
      }
    }
    out.push({ nals, data: joinNalUnits(nals), keyframe });
  }
};
function splitAccessUnits(data, options) {
  const splitter = new AnnexBSplitter(options);
  return [...splitter.push(data), ...splitter.flush()];
}
function spsCodec(sps) {
  if (nalType(sps) !== NalUnitType.Sps || sps.length < 4)
    throw new Error("Not an SPS NAL unit");
  const [profile, constraints, level] = [sps[1], sps[2], sps[3]];
  const hex = (byte) => byte.toString(16).toUpperCase().padStart(2, "0");
  return { profile, constraints, level, codec: `avc1.${hex(profile)}${hex(constraints)}${hex(level)}` };
}

// dist/video.js
var VIDEO_CLOCK_RATE = 9e4;
var VIDEO_CODEC = "avc1.42E01F";
var PROFILE_BASELINE = 66;
var CONSTRAINT_SET2 = 32;
var VideoStreamType;
(function(VideoStreamType2) {
  VideoStreamType2["Arbitrary"] = "arbitrary";
  VideoStreamType2["Raw"] = "raw";
  VideoStreamType2["H264"] = "h264";
})(VideoStreamType || (VideoStreamType = {}));
function ffmpegPath() {
  return process.env.FFMPEG_PATH ?? "ffmpeg";
}
function toCodecProfile(au) {
  let changed = false;
  const nals = au.nals.map((nal) => {
    if (nalType(nal) !== NalUnitType.Sps || nal[1] !== PROFILE_BASELINE || nal[2] & CONSTRAINT_SET2)
      return nal;
    const sps = Buffer.from(nal);
    sps[2] = sps[2] | CONSTRAINT_SET2;
    changed = true;
    return sps;
  });
  return changed ? { ...au, nals, data: joinNalUnits(nals) } : au;
}
function ffmpegOutput(ffmpeg) {
  const output = new PassThrough();
  ffmpeg.stdout.pipe(output, { end: false });
  ffmpeg.once("close", (code, signal) => {
    if (code === 0)
      output.end();
    else
      output.destroy(new Error(`FFmpeg exited with ${code ?? signal}`));
  });
  return output;
}
var AccessUnitSource = class {
  output;
  process;
  units = [];
  /** No more units will be added. */
  done = false;
  /** Raw frames written to this encoder. */
  written = 0;
  /** Access units it produced. */
  produced = 0;
  splitter = new AnnexBSplitter();
  killed = false;
  constructor(output, process2, onUnit, onError) {
    this.output = output;
    this.process = process2;
    output.on("data", (chunk) => {
      for (const unit of this.splitter.push(chunk))
        this.add(unit);
      onUnit();
    });
    output.once("end", () => {
      for (const unit of this.splitter.flush())
        this.add(unit);
      this.done = true;
      onUnit();
    });
    output.once("error", (error) => {
      this.done = true;
      onError(error);
    });
    output.once("close", () => {
      this.done = true;
      onUnit();
    });
    if (process2) {
      process2.once("error", (error) => output.destroy(error));
      process2.stdin.on("error", () => {
      });
      process2.once("close", (code, signal) => {
        if (code !== 0 && !this.killed)
          onError(new Error(`FFmpeg encoder exited with ${code ?? signal}`));
      });
    }
  }
  write(frame) {
    this.written++;
    this.process.stdin.write(frame);
  }
  add(unit) {
    this.produced++;
    this.units.push(toCodecProfile(unit));
  }
  end() {
    this.process?.stdin.end();
  }
  kill() {
    this.killed = true;
    this.output.destroy();
    if (this.process && this.process.exitCode === null)
      this.process.kill("SIGKILL");
  }
};
var MAX_QUEUED_UNITS = 4;
var MAX_IN_FLIGHT = 2;
var VideoResource = class {
  metadata;
  width;
  height;
  fps;
  /** Milliseconds played so far. */
  playbackDuration = 0;
  /** Why the input stopped early, when it did (for example FFmpeg missing or a bad file). */
  error;
  /** Encoders in output order; the head is drained before moving on. */
  sources = [];
  input;
  frameBytes;
  encoderArgs;
  pendingRaw = Buffer.alloc(0);
  inputEnded = false;
  keyframeWanted = false;
  frames = 0;
  destroyed = false;
  /** @internal Use `createVideoResource`. */
  constructor(input, options) {
    this.metadata = options.metadata;
    this.width = options.width;
    this.height = options.height;
    this.fps = options.fps;
    this.frameBytes = options.width * options.height * 3 / 2;
    this.encoderArgs = options.encoderArgs;
    this.input = input;
    input.once("error", (error) => this.fail(error));
    if (!this.encoderArgs) {
      this.sources.push(new AccessUnitSource(input, void 0, this.flow, this.fail));
      return;
    }
    input.on("data", (chunk) => this.raw(chunk));
    input.once("end", () => {
      this.inputEnded = true;
      this.flow();
    });
    input.once("close", () => {
      if (this.inputEnded)
        return;
      this.inputEnded = true;
      this.flow();
    });
    this.spawnEncoder();
  }
  /** True once every frame was read. */
  get ended() {
    return this.destroyed || this.sources.every((source) => source.done && !source.units.length);
  }
  /** True when at least one frame is ready. */
  get readable() {
    return this.sources.some((source) => source.units.length > 0);
  }
  /**
   * Asks for an IDR as soon as possible (the engine's `VideoKeyframeNeeded`). Returns false when
   * the resource cannot produce one on demand (`H264` input) or has ended.
   */
  requestKeyframe() {
    if (!this.encoderArgs || this.destroyed || this.inputEnded)
      return false;
    if (this.frames === 0)
      return true;
    this.keyframeWanted = true;
    return true;
  }
  /** @internal The next access unit, or undefined when none is buffered yet. */
  read() {
    while (this.sources.length) {
      const head = this.sources[0];
      const unit = head.units.shift();
      if (unit) {
        const duration = VIDEO_CLOCK_RATE / this.fps;
        const frame = {
          data: unit.data,
          keyframe: unit.keyframe,
          timestamp: Math.round(this.frames * duration),
          duration
        };
        this.frames++;
        this.playbackDuration = this.frames * 1e3 / this.fps;
        this.flow();
        return frame;
      }
      if (!head.done || this.sources.length === 1)
        break;
      this.sources.shift();
    }
    return void 0;
  }
  /** @internal */
  destroy() {
    this.destroyed = true;
    this.input.destroy();
    for (const source of this.sources)
      source.kill();
  }
  fail = (error) => {
    this.error ??= error;
    this.destroy();
  };
  spawnEncoder() {
    const encoder = spawn(ffmpegPath(), this.encoderArgs, { stdio: ["pipe", "pipe", "inherit"] });
    const source = new AccessUnitSource(encoder.stdout, encoder, this.flow, this.fail);
    this.sources.push(source);
    return source;
  }
  raw(chunk) {
    this.pendingRaw = this.pendingRaw.length ? Buffer.concat([this.pendingRaw, chunk]) : chunk;
    this.flow();
  }
  /** Units queued for reading, across encoders. */
  get queued() {
    return this.sources.reduce((sum, source) => sum + source.units.length, 0);
  }
  /**
   * Feeds raw frames to the encoder while little is queued or in flight, and pauses the input
   * otherwise. FFmpeg reads its input ahead, so frames are held back here rather than in the
   * encoder: a frame still here can go to a fresh encoder when an IDR is wanted.
   */
  flow = () => {
    if (this.destroyed)
      return;
    if (!this.encoderArgs) {
      const source = this.sources[0];
      if (source.units.length > MAX_QUEUED_UNITS)
        source.output.pause();
      else
        source.output.resume();
      return;
    }
    while (this.pendingRaw.length >= this.frameBytes) {
      let encoder = this.sources.at(-1);
      if (encoder.written - encoder.produced >= MAX_IN_FLIGHT || this.queued >= MAX_QUEUED_UNITS)
        break;
      const frame = this.pendingRaw.subarray(0, this.frameBytes);
      this.pendingRaw = this.pendingRaw.subarray(this.frameBytes);
      if (this.keyframeWanted) {
        this.keyframeWanted = false;
        if (encoder.written) {
          encoder.end();
          encoder = this.spawnEncoder();
        }
      }
      encoder.write(frame);
    }
    if (this.pendingRaw.length >= this.frameBytes)
      this.input.pause();
    else if (this.inputEnded)
      this.sources.at(-1).end();
    else if (this.input.isPaused())
      this.input.resume();
  };
};
function encoderArgs(width, height, fps, bitrate, gop) {
  return [
    "-hide_banner",
    "-loglevel",
    "error",
    "-f",
    "rawvideo",
    "-pix_fmt",
    "yuv420p",
    "-s",
    `${width}x${height}`,
    "-r",
    String(fps),
    "-i",
    "pipe:0",
    "-an",
    "-c:v",
    "libx264",
    "-profile:v",
    "baseline",
    "-level:v",
    "3.1",
    "-preset",
    "veryfast",
    "-tune",
    "zerolatency",
    "-pix_fmt",
    "yuv420p",
    "-g",
    String(gop),
    "-keyint_min",
    String(gop),
    "-sc_threshold",
    "0",
    "-bf",
    "0",
    "-b:v",
    String(bitrate),
    "-maxrate",
    String(bitrate),
    "-bufsize",
    String(Math.round(bitrate / 2)),
    // SPS and PPS before every IDR, and an AUD in front of each picture.
    "-x264-params",
    "repeat-headers=1",
    "-bsf:v",
    "h264_metadata=aud=insert",
    "-fps_mode",
    "passthrough",
    "-f",
    "h264",
    "pipe:1"
  ];
}
function decodeToRaw(input, width, height, fps, inputArgs) {
  const ffmpeg = spawn(ffmpegPath(), [
    "-hide_banner",
    "-loglevel",
    "error",
    ...inputArgs,
    "-i",
    typeof input === "string" ? input : "pipe:0",
    "-an",
    "-vf",
    `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,fps=${fps},format=yuv420p`,
    "-f",
    "rawvideo",
    "-pix_fmt",
    "yuv420p",
    "pipe:1"
  ], { stdio: ["pipe", "pipe", "inherit"] });
  const output = ffmpegOutput(ffmpeg);
  ffmpeg.once("error", (error) => output.destroy(error));
  ffmpeg.stdin.on("error", () => {
  });
  if (typeof input === "string") {
    ffmpeg.stdin.end();
  } else {
    input.on("error", (error) => output.destroy(error));
    input.pipe(ffmpeg.stdin);
  }
  output.once("close", () => {
    if (typeof input !== "string") {
      input.unpipe(ffmpeg.stdin);
      input.destroy();
    }
    if (ffmpeg.exitCode === null)
      ffmpeg.kill("SIGKILL");
  });
  return output;
}
function createVideoResource(input, options) {
  const { width, height } = options;
  const fps = options.fps ?? 15;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 || width % 2 || height % 2) {
    throw new Error("Video width and height must be positive even integers");
  }
  if (!Number.isFinite(fps) || fps <= 0)
    throw new Error("Video fps must be a positive finite number");
  const type = options.inputType ?? VideoStreamType.Arbitrary;
  const common = { width, height, fps, metadata: options.metadata };
  if (type === VideoStreamType.H264) {
    return new VideoResource(typeof input === "string" ? createReadStream(input) : input, common);
  }
  const gop = options.keyframeInterval ?? Math.max(1, Math.round(fps * 2));
  const args = encoderArgs(width, height, fps, options.bitrate ?? 6e5, gop);
  const raw = type === VideoStreamType.Raw ? typeof input === "string" ? createReadStream(input) : input : decodeToRaw(input, width, height, fps, options.inputArgs ?? []);
  return new VideoResource(raw, { ...common, encoderArgs: args });
}
function createVideoFileWriter(path, options = {}) {
  const ffmpeg = spawn(ffmpegPath(), [
    "-hide_banner",
    "-loglevel",
    "error",
    "-f",
    "h264",
    "-framerate",
    String(options.fps ?? 15),
    "-i",
    "pipe:0",
    ...options.transcode ? [] : ["-c:v", "copy"],
    ...options.outputArgs ?? [],
    "-y",
    path
  ], { stdio: ["pipe", "ignore", "pipe"] });
  let stderr = "";
  ffmpeg.stderr.on("data", (chunk) => {
    stderr = (stderr + chunk.toString()).slice(-4096);
  });
  ffmpeg.stdin.on("error", () => {
  });
  const finished = new Promise((resolve, reject) => {
    ffmpeg.once("error", reject);
    ffmpeg.once("close", (code) => {
      if (code === 0)
        resolve();
      else
        reject(new Error(`FFmpeg exited with ${code}: ${stderr.trim()}`));
    });
  });
  void finished.catch(() => {
  });
  return Object.assign(ffmpeg.stdin, { finished });
}

// dist/video-player.js
var VideoPlayerStatus;
(function(VideoPlayerStatus2) {
  VideoPlayerStatus2["Idle"] = "idle";
  VideoPlayerStatus2["Buffering"] = "buffering";
  VideoPlayerStatus2["Playing"] = "playing";
  VideoPlayerStatus2["Paused"] = "paused";
  VideoPlayerStatus2["AutoPaused"] = "autopaused";
})(VideoPlayerStatus || (VideoPlayerStatus = {}));
var MAX_LAG_FRAMES = 3;
var VideoPlayer = class extends EventEmitter3 {
  current = { status: VideoPlayerStatus.Idle };
  sinks = /* @__PURE__ */ new Map();
  noSubscriber;
  timer;
  /** A tick is running; a listener it notifies must not start another one inside it. */
  /** The frame read just before a Playing listener paused, delivered first on unpause. */
  held;
  ticking = false;
  nextTick = 0;
  /** Output clock in 90 kHz ticks. */
  clock = 0;
  constructor(options = {}) {
    super();
    this.noSubscriber = options.behaviors?.noSubscriber ?? "pause";
  }
  get state() {
    return this.current;
  }
  /** Calls subscribed to this player that are connected and receiving video. */
  get playable() {
    return [...this.sinks.keys()].filter((sink) => sink.ready()).length;
  }
  /** Starts `resource`, replacing whatever was playing. */
  play(resource) {
    if (resource.ended)
      throw new Error("Cannot play a resource that has already ended");
    if (this.current.status !== VideoPlayerStatus.Idle && this.current.resource !== resource) {
      this.current.resource.destroy();
    }
    this.setState({
      status: resource.readable ? VideoPlayerStatus.Playing : VideoPlayerStatus.Buffering,
      resource
    });
    this.start();
  }
  pause() {
    if (this.current.status !== VideoPlayerStatus.Playing && this.current.status !== VideoPlayerStatus.Buffering) {
      return false;
    }
    this.setState({ status: VideoPlayerStatus.Paused, resource: this.current.resource });
    return true;
  }
  unpause() {
    if (this.current.status !== VideoPlayerStatus.Paused && this.current.status !== VideoPlayerStatus.AutoPaused) {
      return false;
    }
    const { resource } = this.current;
    this.setState({ status: VideoPlayerStatus.Playing, resource });
    if (!this.isPlaying(resource))
      return true;
    resource.requestKeyframe();
    this.start();
    return true;
  }
  /** Stops and goes idle. Returns false when already idle. */
  stop() {
    if (this.current.status === VideoPlayerStatus.Idle)
      return false;
    this.current.resource.destroy();
    this.setState({ status: VideoPlayerStatus.Idle });
    return true;
  }
  /** Asks the playing resource for an IDR. Returns false when it cannot produce one or nothing plays. */
  requestKeyframe() {
    return this.current.status !== VideoPlayerStatus.Idle && this.current.resource.requestKeyframe();
  }
  /** @internal */
  subscribe(sink) {
    this.sinks.set(sink, false);
    if (this.current.status === VideoPlayerStatus.AutoPaused && sink.ready())
      this.unpause();
  }
  /** @internal */
  unsubscribe(sink) {
    this.sinks.delete(sink);
  }
  setState(next) {
    const previous = this.current;
    this.current = next;
    if (this.held && (next.status === VideoPlayerStatus.Idle || next.resource !== this.held.resource)) {
      this.held = void 0;
    }
    if (next.status === VideoPlayerStatus.Idle)
      this.halt();
    if (previous.status !== next.status || "resource" in previous && "resource" in next && previous.resource !== next.resource) {
      this.emit("stateChange", previous, next);
      if (this.current === next)
        this.emit(next.status, previous, next);
    }
  }
  /** Whether `resource` still plays, after listeners notified of a transition had their say. */
  isPlaying(resource) {
    return this.current.status === VideoPlayerStatus.Playing && this.current.resource === resource;
  }
  start() {
    if (this.timer || this.ticking)
      return;
    this.nextTick = performance.now();
    this.tick();
  }
  halt() {
    clearTimeout(this.timer);
    this.timer = void 0;
  }
  tick = () => {
    this.timer = void 0;
    this.ticking = true;
    try {
      this.step();
    } catch (error) {
      this.stop();
      if (this.listenerCount("error"))
        this.emit("error", error);
    } finally {
      this.ticking = false;
    }
    if (this.timer || this.current.status === VideoPlayerStatus.Idle)
      return;
    const interval = 1e3 / this.current.resource.fps;
    const now = performance.now();
    this.nextTick += interval;
    if (now - this.nextTick > MAX_LAG_FRAMES * interval)
      this.nextTick = now + interval;
    this.timer = setTimeout(this.tick, Math.max(0, this.nextTick - now));
  };
  /** Ready sinks; asks for an IDR when one became ready since the last frame. */
  readySinks(resource) {
    const ready2 = [];
    let joined = false;
    for (const [sink, wasReady] of this.sinks) {
      const isReady = sink.ready();
      if (isReady)
        ready2.push(sink);
      if (isReady && !wasReady)
        joined = true;
      this.sinks.set(sink, isReady);
    }
    if (joined)
      resource.requestKeyframe();
    return ready2;
  }
  step() {
    const state = this.current;
    if (state.status === VideoPlayerStatus.Idle)
      return;
    const { resource } = state;
    if (resource.error)
      throw resource.error;
    const ready2 = this.readySinks(resource);
    if (state.status === VideoPlayerStatus.AutoPaused && ready2.length) {
      this.setState({ status: VideoPlayerStatus.Playing, resource });
      return;
    }
    if (!ready2.length && (state.status === VideoPlayerStatus.Playing || state.status === VideoPlayerStatus.Buffering)) {
      if (this.noSubscriber === "stop") {
        this.stop();
        return;
      }
      if (this.noSubscriber === "pause") {
        this.setState({ status: VideoPlayerStatus.AutoPaused, resource });
        return;
      }
    }
    if (state.status === VideoPlayerStatus.Paused || state.status === VideoPlayerStatus.AutoPaused)
      return;
    const duration = VIDEO_CLOCK_RATE / resource.fps;
    let frame = this.held?.resource === resource ? this.held.frame : void 0;
    this.held = void 0;
    if (!frame) {
      if (resource.ended) {
        this.setState({ status: VideoPlayerStatus.Idle });
        return;
      }
      frame = resource.read();
      if (!frame) {
        this.clock += duration;
        if (state.status !== VideoPlayerStatus.Buffering)
          this.setState({ status: VideoPlayerStatus.Buffering, resource });
        return;
      }
    }
    if (state.status === VideoPlayerStatus.Buffering) {
      this.setState({ status: VideoPlayerStatus.Playing, resource });
      if (!this.isPlaying(resource)) {
        if (this.current.status !== VideoPlayerStatus.Idle && this.current.resource === resource) {
          this.held = { resource, frame };
        }
        return;
      }
    }
    const out = { ...frame, timestamp: Math.round(this.clock), duration };
    this.clock += duration;
    for (const sink of ready2)
      if (this.sinks.has(sink))
        sink.writeVideoFrame(out);
  }
};
function createVideoPlayer(options) {
  return new VideoPlayer(options);
}

// dist/call.js
var CallStatus;
(function(CallStatus2) {
  CallStatus2["Offering"] = "offering";
  CallStatus2["Ringing"] = "ringing";
  CallStatus2["Waiting"] = "waiting";
  CallStatus2["Connecting"] = "connecting";
  CallStatus2["Active"] = "active";
  CallStatus2["Ended"] = "ended";
})(CallStatus || (CallStatus = {}));
var userOf = (jid) => jid.replace(/:\d+@/, "@");
var Call = class extends EventEmitter4 {
  wasm;
  direction;
  receiver;
  /** Incoming video, per sender. Also reachable as `call.receiver.video(jid)`. */
  videoReceiver;
  current;
  player;
  videoPlayer;
  /** Identity of the current subscription of each kind, so a stale handle cannot detach a newer one. */
  audioSubscription;
  videoSubscription;
  framesDropped = 0;
  videoFramesDropped = 0;
  localHangup = false;
  hangingUp;
  peerReason;
  mediaClose;
  lostConnection = false;
  eventsDrained = false;
  sendingVideo;
  /**
   * Bumped by stopVideo(), so a start that completes after a stop leaves video off. A start that
   * fails changes nothing, so it cannot cancel an earlier start.
   */
  videoStops = 0;
  /**
   * Video starts and stops reach the engine one at a time, in call order. A start can wait on the
   * engine (a group call's lock), and a stop that overtook it would leave the engine sending.
   */
  videoQueue = Promise.resolve();
  grouped;
  /** Connected participants of the last roster, by user jid. */
  connected = /* @__PURE__ */ new Map();
  sink = {
    ready: () => this.current.status === CallStatus.Active,
    writeFrame: (frame) => {
      if (!this.wasm.pushPcm(frame))
        this.framesDropped++;
    }
  };
  videoSink = {
    ready: () => this.current.status === CallStatus.Active && this.sendingVideo,
    writeVideoFrame: (frame) => {
      if (!this.wasm.pushVideo(frame.data, frame.timestamp >>> 0))
        this.videoFramesDropped++;
    }
  };
  /** @internal */
  constructor(wasm2, direction, options = {}) {
    super();
    this.wasm = wasm2;
    this.direction = direction;
    this.grouped = options.kind === "group";
    this.sendingVideo = options.video ?? false;
    this.videoReceiver = new VideoReceiver({ requestKeyframe: () => this.wasm.requestPeerKeyframe(true) });
    this.receiver = new CallReceiver(() => this.peer, this.videoReceiver);
    this.current = { status: direction === "outgoing" ? CallStatus.Offering : CallStatus.Connecting };
    void this.pumpEvents();
    void this.pumpAudio();
    void this.pumpVideo();
    void this.wasm.waitEnded().then(() => this.refresh());
  }
  get id() {
    return this.wasm.id;
  }
  /**
   * The other side: the answering device (or the user, before one answered) of a 1:1 call, and
   * `<call-id>@call` for a group call.
   */
  get peer() {
    return this.wasm.peer;
  }
  /** Who started the call. */
  get creator() {
    return this.wasm.creator;
  }
  get kind() {
    if (!this.grouped && this.wasm.groupState() !== void 0)
      this.grouped = true;
    return this.grouped ? "group" : "direct";
  }
  get isGroup() {
    return this.kind === "group";
  }
  get state() {
    return this.current;
  }
  get status() {
    return this.current.status;
  }
  get muted() {
    return this.wasm.isMuted();
  }
  /** True while we send video. */
  get videoEnabled() {
    return this.sendingVideo;
  }
  /** WhatsApp's video state of each direction, or undefined once the call ended. */
  get videoStates() {
    return this.wasm.videoStates();
  }
  /** @internal The media engine's counters as a debug string, for diagnostics. Not a stable format. */
  get mediaStats() {
    return this.wasm.mediaStats();
  }
  /** Roster, waiting room, raised hands and screen shares. Undefined for a 1:1 call. */
  get groupState() {
    return this.wasm.groupState();
  }
  /** Everyone connected to a group call (you included), from the latest roster. Empty for a 1:1 call. */
  get participants() {
    return (this.groupState?.snapshot?.participants ?? []).filter((participant) => participant.state === "connected");
  }
  /** The waiting room of a call-link call, when it has one. */
  get waitingRoom() {
    return this.groupState?.waitingRoom ?? void 0;
  }
  subscribe(player) {
    const subscription = {};
    if (player instanceof VideoPlayer) {
      this.videoPlayer?.unsubscribe(this.videoSink);
      this.videoPlayer = player;
      this.videoSubscription = subscription;
      player.subscribe(this.videoSink);
      return {
        player,
        unsubscribe: () => {
          if (this.videoSubscription !== subscription)
            return;
          player.unsubscribe(this.videoSink);
          this.videoPlayer = void 0;
          this.videoSubscription = void 0;
        }
      };
    }
    this.player?.unsubscribe(this.sink);
    this.player = player;
    this.audioSubscription = subscription;
    player.subscribe(this.sink);
    return {
      player,
      unsubscribe: () => {
        if (this.audioSubscription !== subscription)
          return;
        player.unsubscribe(this.sink);
        this.player = void 0;
        this.audioSubscription = void 0;
      }
    };
  }
  /** Mutes the microphone side and tells the other side, like the mute button in the app. */
  async setMuted(muted) {
    await this.wasm.setMuted(muted);
  }
  /**
   * Turns our video on. In a 1:1 call this asks the peer to upgrade to video; in a group call
   * whose media is video it starts sending. Frames come from the subscribed VideoPlayer.
   */
  async startVideo(options = {}) {
    const stops = this.videoStops;
    await this.queueVideo(() => this.wasm.startVideo(this.fps(options)));
    this.videoStarted(stops);
  }
  /** Accepts the peer's request to upgrade to video (`videoUpgradeRequest`), sending ours too. */
  async acceptVideo(options = {}) {
    const stops = this.videoStops;
    await this.queueVideo(() => this.wasm.acceptVideo(this.fps(options)));
    this.videoStarted(stops);
  }
  /** Turns our video back on after `stopVideo()` in a call that is already video. */
  async resumeVideo(options = {}) {
    const stops = this.videoStops;
    await this.queueVideo(() => this.wasm.resumeVideo(this.fps(options)));
    this.videoStarted(stops);
  }
  /**
   * The engine turned our video on. A call that ended meanwhile stays without video, and so does
   * one where stopVideo() was called meanwhile.
   */
  videoStarted(stops) {
    if (this.current.status === CallStatus.Ended || stops !== this.videoStops)
      return;
    this.sendingVideo = true;
    this.videoPlayer?.requestKeyframe();
  }
  /** Stops sending video. The other side's video keeps arriving. */
  async stopVideo() {
    this.videoStops++;
    this.sendingVideo = false;
    await this.queueVideo(() => this.wasm.stopVideo());
  }
  /** Runs `op` after every video start or stop called before it, whether those succeeded or not. */
  queueVideo(op) {
    const run = this.videoQueue.then(op, op);
    this.videoQueue = run.then(() => {
    }, () => {
    });
    return run;
  }
  /** Re-sends a video upgrade request the peer has not answered yet. */
  async reRequestVideoUpgrade() {
    await this.wasm.reRequestVideoUpgrade();
  }
  /** Rotation of our camera in quarter turns clockwise (0 to 3). */
  async setVideoOrientation(quarterTurns) {
    await this.wasm.setVideoOrientation(quarterTurns);
  }
  /** Asks the other side (every video sender, in a group) for a keyframe. Throttled. */
  requestKeyframe() {
    this.wasm.requestPeerKeyframe(true);
  }
  /** Forward error correction on our video in a 1:1 call. On by default. */
  setVideoFec(enabled) {
    this.wasm.setVideoFec(enabled);
  }
  /** Invites `jid` (a user not in the call yet). A 1:1 call becomes a group call. */
  async invite(jid) {
    await this.wasm.inviteParticipant(jid);
    this.grouped = true;
  }
  /** Rings `jid` again, a roster member who is not connected. */
  async ring(jid) {
    await this.wasm.ringParticipant(jid);
  }
  /** Raises (or lowers) our hand in a group call. */
  async raiseHand(raised = true) {
    await this.wasm.setHandRaised(raised);
  }
  /** Sends an emoji reaction in a group call; an empty string removes ours. */
  react(emoji) {
    this.wasm.sendReaction(emoji);
  }
  /** Marks our video as a screen share, or back as camera with `stopScreenShare()`. */
  async startScreenShare(screenShareId) {
    await this.wasm.startScreenShare(screenShareId);
  }
  async stopScreenShare() {
    await this.wasm.stopScreenShare();
  }
  /** Call links: require (or stop requiring) an admin to admit people. */
  async setApprovalRequired(required) {
    await this.wasm.setApprovalRequired(required);
  }
  /** Call links: lets `jid` in from the waiting room. */
  async admit(jid) {
    await this.wasm.admitWaitingUser(jid);
  }
  /** Call links: turns `jid` away from the waiting room. */
  async deny(jid) {
    await this.wasm.denyWaitingUser(jid);
  }
  stats() {
    return {
      codec: "mlow",
      ...this.wasm.stats(),
      framesDropped: this.framesDropped,
      videoFramesDropped: this.videoFramesDropped
    };
  }
  /** Hangs up (leaves, in a group call). Safe to call more than once, also concurrently. */
  hangup() {
    if (this.current.status === CallStatus.Ended)
      return Promise.resolve();
    this.hangingUp ??= (async () => {
      this.localHangup = true;
      await this.wasm.terminate();
      this.end({ by: "local" });
    })();
    return this.hangingUp;
  }
  /** Alias of `hangup()`, for discord.js muscle memory. */
  destroy() {
    return this.hangup();
  }
  /** @internal A signaling stanza for this call arrived. */
  signal(action) {
    if (!this.isGroup) {
      if (action.type === "terminate")
        this.peerReason = action.reason ?? "terminate";
      if (action.type === "reject" && !action.reason)
        this.peerReason = "declined";
    } else if (action.type === "terminate" && action.reason === "group_call_ended") {
      this.peerReason = action.reason;
    }
    this.refresh();
  }
  /** @internal WhatsApp reported the peer's device ringing. */
  ringing() {
    if (this.direction === "outgoing" && this.current.status === CallStatus.Offering)
      this.setStatus(CallStatus.Ringing);
  }
  /** @internal The socket closed; the engine is ending every call locally. */
  connectionLost() {
    this.lostConnection = true;
  }
  /** @internal Re-reads the engine's phase. */
  refresh() {
    if (this.current.status === CallStatus.Ended)
      return;
    const phase = this.wasm.phase();
    const groupUp = this.isGroup && (this.groupState?.snapshot?.participants ?? []).filter((participant) => participant.state === "connected").length > 1;
    if (groupUp && (phase === "calling" || phase === "ringing" || phase === "connecting")) {
      return this.setStatus(CallStatus.Active);
    }
    switch (phase) {
      case "calling":
        return this.setStatus(this.direction === "outgoing" ? CallStatus.Offering : CallStatus.Connecting);
      case "ringing":
        return this.setStatus(this.direction === "outgoing" ? CallStatus.Ringing : CallStatus.Connecting);
      case "waiting":
        return this.setStatus(CallStatus.Waiting);
      case "connecting":
        return this.setStatus(CallStatus.Connecting);
      case "active":
        return this.setStatus(this.wasm.mediaConnected() || this.isGroup ? CallStatus.Active : CallStatus.Connecting);
      default:
        return this.endedByEngine();
    }
  }
  fps(options) {
    if (options.fps)
      return options.fps;
    const state = this.videoPlayer?.state;
    return state && "resource" in state ? state.resource.fps : void 0;
  }
  /**
   * The engine says the call is over. The reason comes from what we saw: a local hangup, a peer
   * terminate, a closed socket, or a media failure (which arrives on the event stream, so wait for
   * that stream to drain before blaming the peer).
   */
  endedByEngine() {
    if (this.localHangup)
      return this.end({ by: "local" });
    if (this.lostConnection)
      return this.end({ by: "connection" });
    if (this.peerReason)
      return this.end({ by: "peer", reason: this.peerReason });
    if (this.mediaClose)
      return this.end({ by: "media", ...this.mediaClose });
    if (!this.eventsDrained) {
      setTimeout(() => {
        this.eventsDrained = true;
        this.refresh();
      }, 1e3).unref?.();
      return;
    }
    this.end({ by: "peer" });
  }
  setStatus(status) {
    if (this.current.status === status)
      return;
    const previous = this.current;
    this.current = { status };
    this.emit("stateChange", previous, this.current);
    this.emit(status, previous, this.current);
  }
  end(reason) {
    if (this.current.status === CallStatus.Ended)
      return;
    const previous = this.current;
    this.current = { status: CallStatus.Ended, endReason: reason };
    this.player?.unsubscribe(this.sink);
    this.player = void 0;
    this.audioSubscription = void 0;
    this.videoPlayer?.unsubscribe(this.videoSink);
    this.videoPlayer = void 0;
    this.videoSubscription = void 0;
    this.sendingVideo = false;
    this.receiver.close();
    this.videoReceiver.close();
    this.emit("stateChange", previous, this.current);
    this.emit(CallStatus.Ended, previous, this.current);
  }
  /** Emits join and leave events against the previous roster's connected set. */
  roster(update) {
    this.grouped = true;
    const next = new Map(update.participants.filter((participant) => participant.state === "connected").map((participant) => [participant.jid, participant]));
    const previous = this.connected;
    this.connected = next;
    this.emit("rosterUpdate", update);
    for (const [jid, participant] of next) {
      if (!previous.has(jid))
        this.emit("participantJoin", participant);
    }
    for (const [jid, participant] of previous) {
      if (!next.has(jid))
        this.emit("participantLeave", participant);
    }
    this.refresh();
  }
  handle(event) {
    switch (event.type) {
      case "mediaConnected":
        this.refresh();
        break;
      case "closed": {
        const { reason, detail } = event;
        if (reason !== "local") {
          this.mediaClose = { reason: reason ?? "unknown", detail };
          if (!this.localHangup && !this.peerReason && !this.lostConnection)
            this.end({ by: "media", ...this.mediaClose });
        }
        break;
      }
      case "relayAllocateFailed":
      case "relayAllocateTimedOut":
      case "mediaSetupFailed":
      case "relayReconnectTimedOut": {
        const { code, reason } = event;
        const detail = code ?? reason;
        if (this.listenerCount("error")) {
          const suffix = detail === void 0 || detail === "" ? "" : ` (${detail})`;
          this.emit("error", new Error(`call media failed: ${event.type}${suffix}`));
        }
        break;
      }
      case "videoKeyframeNeeded":
        this.videoPlayer?.requestKeyframe();
        this.emit("keyframeNeeded");
        break;
      case "peerVideoStateChanged": {
        const { source, state, upgradeRequest } = event;
        this.emit("peerVideo", state, source);
        if (upgradeRequest)
          this.emit("videoUpgradeRequest", source);
        break;
      }
      case "groupUpdated":
        this.roster(event.update);
        break;
      case "waitingRoomUpdated":
        this.grouped = true;
        this.emit("waitingRoom", event.room);
        this.refresh();
        break;
      case "handRaised": {
        const { participant, raised } = event;
        this.emit("handRaised", participant, raised);
        break;
      }
      case "screenShareChanged": {
        const { participant, state } = event;
        this.emit("screenShare", participant, state);
        break;
      }
      case "reaction": {
        const { participant, device, emoji, removed } = event;
        this.emit("reaction", { participant, device, emoji, removed });
        break;
      }
    }
    this.emit("debug", event);
  }
  async pumpEvents() {
    for (; ; ) {
      const event = await this.wasm.nextEvent();
      if (!event)
        break;
      this.handle(event);
    }
    this.eventsDrained = true;
    this.refresh();
  }
  async pumpAudio() {
    for (; ; ) {
      const frame = await this.wasm.pullPcm();
      if (!frame)
        break;
      this.receiver.frame(frame);
    }
  }
  async pumpVideo() {
    for (; ; ) {
      const frame = await this.wasm.pullVideo();
      if (!frame)
        break;
      const device = frame.device ?? this.peer;
      this.videoReceiver.frame({
        data: frame.data,
        keyframe: frame.keyframe,
        orientation: (frame.orientation & 3) * 90,
        sender: frame.sender ?? userOf(device),
        device,
        timestamp: frame.timestamp
      });
    }
  }
};

// dist/relay/node.js
import { Buffer as Buffer3 } from "node:buffer";

// dist/relay/connection.js
var RELAY_CHANNEL_LABEL = "pre-negotiated";
var RELAY_CHANNEL_OPTIONS = { negotiated: true, id: 0, maxRetransmits: 0 };
function openRelay(events, { timeoutMs = 1e4 }, start, cleanup) {
  return new Promise((resolve, reject) => {
    let closed = false;
    let opened = false;
    const finish = (reason) => {
      if (closed)
        return;
      closed = true;
      clearTimeout(timer);
      if (!opened)
        reject(new Error(reason ?? "Relay channel closed before opening"));
      try {
        cleanup();
      } finally {
        events.onClose(reason);
      }
    };
    const timer = setTimeout(() => finish("Timed out opening the relay channel"), timeoutMs);
    const connection = {
      get closed() {
        return closed;
      },
      open(send, bufferedAmount) {
        if (closed || opened)
          return;
        opened = true;
        clearTimeout(timer);
        resolve({
          send(packet) {
            if (!closed)
              send(packet);
          },
          close: () => finish(),
          bufferedAmount: () => closed || !bufferedAmount ? 0 : bufferedAmount()
        });
      },
      packet(packet) {
        if (!closed)
          events.onPacket(packet);
      },
      fail: finish,
      close: () => finish()
    };
    void start(connection).catch(() => finish("Could not negotiate the relay connection"));
  });
}

// dist/relay/sdp.js
var RELAY_FINGERPRINT = "F9:CA:0C:98:A3:CC:71:D6:42:CE:5A:E2:53:D2:15:20:D3:1B:BA:D8:57:A4:F0:AF:BE:0B:FB:F3:6B:0C:A0:68";
var WEB_CLIENT_RELAY_PORT = 3480;
function buildRelayAnswerSdp(offer, { ip, port, iceUfrag, icePwd }) {
  if (!/^[\da-f:.]+$/i.test(ip) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Invalid relay address");
  }
  if (!/^\S+$/.test(iceUfrag) || !/^\S+$/.test(icePwd)) {
    throw new Error("Invalid relay ICE credentials");
  }
  const ports = port === WEB_CLIENT_RELAY_PORT ? [port] : [port, WEB_CLIENT_RELAY_PORT];
  return offer.trimEnd().split(/\r?\n/).filter((line) => !/^a=(?:candidate:|end-of-candidates$|ice-options:)/.test(line)).map((line) => {
    if (line === "a=setup:actpass")
      return "a=setup:passive";
    if (line.startsWith("a=ice-ufrag:"))
      return `a=ice-ufrag:${iceUfrag}`;
    if (line.startsWith("a=ice-pwd:"))
      return `a=ice-pwd:${icePwd}`;
    if (line.startsWith("a=fingerprint:"))
      return `a=fingerprint:sha-256 ${RELAY_FINGERPRINT}`;
    if (line.startsWith("a=max-message-size:"))
      return "a=max-message-size:1500";
    return line;
  }).concat(...ports.map((candidatePort, index) => `a=candidate:${index + 2} 1 udp ${2122262783 - index} ${ip} ${candidatePort} typ host generation 0 network-cost 5`), "a=end-of-candidates", "").join("\r\n");
}

// dist/relay/node.js
var SHED_ALL_BYTES = 12e4;
function createNodeDatachannelDialer(options = {}) {
  return (endpoint, events) => {
    let peer;
    return openRelay(events, options, async (connection) => {
      let native;
      try {
        const packageName = "node-datachannel";
        native = await import(packageName);
      } catch {
        connection.fail("Could not load node-datachannel. Install it to use the Node relay dialer.");
        return;
      }
      if (connection.closed)
        return;
      const pc = new native.PeerConnection("baileys-voip-relay", { iceServers: [], disableAutoNegotiation: true });
      peer = pc;
      pc.onStateChange((state) => {
        if (state === "failed")
          connection.fail("Relay peer connection failed");
        if (state === "closed")
          connection.close();
      });
      pc.onIceStateChange((state) => {
        if (state === "failed")
          connection.fail("Relay ICE connection failed");
      });
      const channel = pc.createDataChannel(RELAY_CHANNEL_LABEL, { ...RELAY_CHANNEL_OPTIONS, unordered: true });
      const stats = { sentPackets: 0, sentBytes: 0, shedAll: 0, maxBacklog: 0 };
      let report;
      channel.onOpen(() => {
        if (options.onSendStats) {
          const onSendStats = options.onSendStats;
          report = setInterval(() => {
            onSendStats({ ...stats });
            Object.assign(stats, { sentPackets: 0, sentBytes: 0, shedAll: 0, maxBacklog: 0 });
          }, 5e3);
          report.unref?.();
        }
        connection.open((packet) => {
          if (!channel.isOpen())
            return;
          const backlog = channel.bufferedAmount();
          if (backlog > stats.maxBacklog)
            stats.maxBacklog = backlog;
          if (backlog > SHED_ALL_BYTES)
            return void stats.shedAll++;
          stats.sentPackets++;
          stats.sentBytes += packet.byteLength;
          try {
            channel.sendMessageBinary(Buffer3.from(packet.buffer, packet.byteOffset, packet.byteLength));
          } catch (error) {
            if (channel.isOpen())
              throw error;
          }
        }, () => channel.bufferedAmount());
      });
      channel.onClosed(() => {
        clearInterval(report);
        connection.close();
      });
      channel.onError(() => connection.fail("Relay data channel failed"));
      channel.onMessage((message) => {
        if (typeof message !== "string") {
          connection.packet(message instanceof ArrayBuffer ? new Uint8Array(message) : message);
        }
      });
      pc.onLocalDescription((sdp) => {
        if (connection.closed)
          return;
        try {
          pc.setRemoteDescription(buildRelayAnswerSdp(sdp, endpoint), "answer");
        } catch {
          connection.fail("Could not negotiate the relay connection");
        }
      });
      pc.setLocalDescription("offer");
    }, () => peer?.close());
  };
}

// pkg/baileys_voip.js
var baileys_voip_exports = {};
__export(baileys_voip_exports, {
  VoipCall: () => VoipCall,
  VoipEngine: () => VoipEngine,
  default: () => __wbg_init,
  initSync: () => initSync,
  install_clocks: () => install_clocks,
  setVoipLogger: () => setVoipLogger
});
var VoipCall = class _VoipCall {
  static __wrap(ptr) {
    const obj = Object.create(_VoipCall.prototype);
    obj.__wbg_ptr = ptr;
    VoipCallFinalization.register(obj, obj.__wbg_ptr, obj);
    return obj;
  }
  __destroy_into_raw() {
    const ptr = this.__wbg_ptr;
    this.__wbg_ptr = 0;
    VoipCallFinalization.unregister(this);
    return ptr;
  }
  free() {
    const ptr = this.__destroy_into_raw();
    wasm.__wbg_voipcall_free(ptr, 0);
  }
  /**
   * Accept the peer's outstanding video upgrade request.
   * @param {number | null} [fps]
   * @returns {Promise<any>}
   */
  acceptVideo(fps) {
    const ret = wasm.voipcall_acceptVideo(this.__wbg_ptr, !isLikeNone(fps), isLikeNone(fps) ? 0 : fps);
    return ret;
  }
  /**
   * @param {string} jid
   * @returns {Promise<any>}
   */
  admitWaitingUser(jid) {
    const ptr0 = passStringToWasm0(jid, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.voipcall_admitWaitingUser(this.__wbg_ptr, ptr0, len0);
    return ret;
  }
  /**
   * @returns {string}
   */
  get creator() {
    let deferred1_0;
    let deferred1_1;
    try {
      const ret = wasm.voipcall_creator(this.__wbg_ptr);
      deferred1_0 = ret[0];
      deferred1_1 = ret[1];
      return getStringFromWasm0(ret[0], ret[1]);
    } finally {
      wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
  }
  /**
   * @param {string} jid
   * @returns {Promise<any>}
   */
  denyWaitingUser(jid) {
    const ptr0 = passStringToWasm0(jid, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.voipcall_denyWaitingUser(this.__wbg_ptr, ptr0, len0);
    return ret;
  }
  /**
   * `{ snapshot, waitingRoom, raisedHands, screenShares }` for a group or call-link call,
   * `undefined` for a 1:1 call.
   * @returns {any}
   */
  groupState() {
    const ret = wasm.voipcall_groupState(this.__wbg_ptr);
    return ret;
  }
  /**
   * @returns {string}
   */
  get id() {
    let deferred1_0;
    let deferred1_1;
    try {
      const ret = wasm.voipcall_id(this.__wbg_ptr);
      deferred1_0 = ret[0];
      deferred1_1 = ret[1];
      return getStringFromWasm0(ret[0], ret[1]);
    } finally {
      wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
  }
  /**
   * The jid the call was placed to or received from, before any device answered.
   * @returns {string}
   */
  get initialPeer() {
    let deferred1_0;
    let deferred1_1;
    try {
      const ret = wasm.voipcall_initialPeer(this.__wbg_ptr);
      deferred1_0 = ret[0];
      deferred1_1 = ret[1];
      return getStringFromWasm0(ret[0], ret[1]);
    } finally {
      wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
  }
  /**
   * Invite a user who is not in the roster yet.
   * @param {string} jid
   * @returns {Promise<any>}
   */
  inviteParticipant(jid) {
    const ptr0 = passStringToWasm0(jid, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.voipcall_inviteParticipant(this.__wbg_ptr, ptr0, len0);
    return ret;
  }
  /**
   * @returns {boolean}
   */
  isMuted() {
    const ret = wasm.voipcall_isMuted(this.__wbg_ptr);
    return ret !== 0;
  }
  /**
   * True once a 1:1 call's media is up. Always false for a group call; use the roster.
   * @returns {boolean}
   */
  mediaConnected() {
    const ret = wasm.voipcall_mediaConnected(this.__wbg_ptr);
    return ret !== 0;
  }
  /**
   * The media engine's counters for this call, as a debug string. For diagnostics only: the
   * format is not stable.
   * @returns {string}
   */
  mediaStats() {
    let deferred1_0;
    let deferred1_1;
    try {
      const ret = wasm.voipcall_mediaStats(this.__wbg_ptr);
      deferred1_0 = ret[0];
      deferred1_1 = ret[1];
      return getStringFromWasm0(ret[0], ret[1]);
    } finally {
      wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
  }
  /**
   * The next call event as `{ type, ... }`, or `undefined` once the stream ended.
   * @returns {Promise<any>}
   */
  nextEvent() {
    const ret = wasm.voipcall_nextEvent(this.__wbg_ptr);
    return ret;
  }
  /**
   * The other side's jid: the answering device of a 1:1 call, `<call-id>@call` for a group.
   * @returns {string}
   */
  get peer() {
    let deferred1_0;
    let deferred1_1;
    try {
      const ret = wasm.voipcall_peer(this.__wbg_ptr);
      deferred1_0 = ret[0];
      deferred1_1 = ret[1];
      return getStringFromWasm0(ret[0], ret[1]);
    } finally {
      wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
  }
  /**
   * `calling`, `ringing`, `waiting`, `connecting`, `active` or `ended`.
   * @returns {string}
   */
  phase() {
    let deferred1_0;
    let deferred1_1;
    try {
      const ret = wasm.voipcall_phase(this.__wbg_ptr);
      deferred1_0 = ret[0];
      deferred1_1 = ret[1];
      return getStringFromWasm0(ret[0], ret[1]);
    } finally {
      wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
  }
  /**
   * The next decoded frame, or `undefined` once the call ended.
   * @returns {Promise<any>}
   */
  pullPcm() {
    const ret = wasm.voipcall_pullPcm(this.__wbg_ptr);
    return ret;
  }
  /**
   * The next received access unit as `{ data, keyframe, orientation, sender?, device?, pid?,
   * timestamp, generation }`, or `undefined` once the call ended.
   * @returns {Promise<any>}
   */
  pullVideo() {
    const ret = wasm.voipcall_pullVideo(this.__wbg_ptr);
    return ret;
  }
  /**
   * Queue one microphone frame. Returns false when the queue is full or the call ended.
   * @param {Int16Array} frame
   * @returns {boolean}
   */
  pushPcm(frame) {
    const ret = wasm.voipcall_pushPcm(this.__wbg_ptr, frame);
    return ret !== 0;
  }
  /**
   * Queue one Annex-B access unit with its 90 kHz timestamp. Returns false when the queue is
   * full or the call ended. Units pushed while video is off are dropped when it starts.
   * @param {Uint8Array} access_unit
   * @param {number} timestamp
   * @returns {boolean}
   */
  pushVideo(access_unit, timestamp) {
    const ret = wasm.voipcall_pushVideo(this.__wbg_ptr, access_unit, timestamp);
    return ret !== 0;
  }
  /**
   * Re-send an upgrade request the peer has not answered yet.
   * @returns {Promise<any>}
   */
  reRequestVideoUpgrade() {
    const ret = wasm.voipcall_reRequestVideoUpgrade(this.__wbg_ptr);
    return ret;
  }
  /**
   * Ask the peer (every video sender in a group) for a keyframe. Throttled by the engine.
   * @param {boolean} immediate
   */
  requestPeerKeyframe(immediate) {
    wasm.voipcall_requestPeerKeyframe(this.__wbg_ptr, immediate);
  }
  /**
   * Re-add our video direction in a call that is already video, after `stopVideo()`.
   * @param {number | null} [fps]
   * @returns {Promise<any>}
   */
  resumeVideo(fps) {
    const ret = wasm.voipcall_resumeVideo(this.__wbg_ptr, !isLikeNone(fps), isLikeNone(fps) ? 0 : fps);
    return ret;
  }
  /**
   * Ring a roster member who is not connected.
   * @param {string} jid
   * @returns {Promise<any>}
   */
  ringParticipant(jid) {
    const ptr0 = passStringToWasm0(jid, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.voipcall_ringParticipant(this.__wbg_ptr, ptr0, len0);
    return ret;
  }
  /**
   * Send an emoji reaction; an empty string removes ours.
   * @param {string} emoji
   */
  sendReaction(emoji) {
    const ptr0 = passStringToWasm0(emoji, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.voipcall_sendReaction(this.__wbg_ptr, ptr0, len0);
    if (ret[1]) {
      throw takeFromExternrefTable0(ret[0]);
    }
  }
  /**
   * Require (or stop requiring) admin approval to join this call-link call.
   * @param {boolean} enabled
   * @returns {Promise<any>}
   */
  setApprovalRequired(enabled) {
    const ret = wasm.voipcall_setApprovalRequired(this.__wbg_ptr, enabled);
    return ret;
  }
  /**
   * @param {boolean} raised
   * @returns {Promise<any>}
   */
  setHandRaised(raised) {
    const ret = wasm.voipcall_setHandRaised(this.__wbg_ptr, raised);
    return ret;
  }
  /**
   * @param {boolean} muted
   * @returns {Promise<any>}
   */
  setMuted(muted) {
    const ret = wasm.voipcall_setMuted(this.__wbg_ptr, muted);
    return ret;
  }
  /**
   * Turn forward error correction on our video on or off (1:1 calls only; on by default).
   * @param {boolean} enabled
   */
  setVideoFec(enabled) {
    wasm.voipcall_setVideoFec(this.__wbg_ptr, enabled);
  }
  /**
   * Camera rotation in quarter turns clockwise (0..=3).
   * @param {number} orientation
   * @returns {Promise<any>}
   */
  setVideoOrientation(orientation) {
    const ret = wasm.voipcall_setVideoOrientation(this.__wbg_ptr, orientation);
    return ret;
  }
  /**
   * @param {number | null} [screen_share_id]
   * @returns {Promise<any>}
   */
  startScreenShare(screen_share_id) {
    const ret = wasm.voipcall_startScreenShare(this.__wbg_ptr, isLikeNone(screen_share_id) ? Number.MAX_SAFE_INTEGER : screen_share_id >>> 0);
    return ret;
  }
  /**
   * Ask the peer to upgrade this call to video, sending from the pushed access units.
   * In a group call whose roster is video this just starts sending.
   * @param {number | null} [fps]
   * @returns {Promise<any>}
   */
  startVideo(fps) {
    const ret = wasm.voipcall_startVideo(this.__wbg_ptr, !isLikeNone(fps), isLikeNone(fps) ? 0 : fps);
    return ret;
  }
  /**
   * @returns {any}
   */
  stats() {
    const ret = wasm.voipcall_stats(this.__wbg_ptr);
    return ret;
  }
  /**
   * @returns {Promise<any>}
   */
  stopScreenShare() {
    const ret = wasm.voipcall_stopScreenShare(this.__wbg_ptr);
    return ret;
  }
  /**
   * Stop sending video. The peer's video keeps arriving.
   * @returns {Promise<any>}
   */
  stopVideo() {
    const ret = wasm.voipcall_stopVideo(this.__wbg_ptr);
    return ret;
  }
  /**
   * Hang up. Resolves with `notified`, `partly`, `local` or `already-ended`.
   * @returns {Promise<any>}
   */
  terminate() {
    const ret = wasm.voipcall_terminate(this.__wbg_ptr);
    return ret;
  }
  /**
   * `{ local, peer }` video states, or `undefined` once the call ended.
   * @returns {any}
   */
  videoStates() {
    const ret = wasm.voipcall_videoStates(this.__wbg_ptr);
    return ret;
  }
  /**
   * Resolves once the call ended for any reason.
   * @returns {Promise<any>}
   */
  waitEnded() {
    const ret = wasm.voipcall_waitEnded(this.__wbg_ptr);
    return ret;
  }
};
if (Symbol.dispose) VoipCall.prototype[Symbol.dispose] = VoipCall.prototype.free;
var VoipEngine = class {
  __destroy_into_raw() {
    const ptr = this.__wbg_ptr;
    this.__wbg_ptr = 0;
    VoipEngineFinalization.unregister(this);
    return ptr;
  }
  free() {
    const ptr = this.__destroy_into_raw();
    wasm.__wbg_voipengine_free(ptr, 0);
  }
  /**
   * Send the early call-scoped `<accept>` for a retained group invitation; `accept(callId)`
   * attaches media afterwards.
   * @param {string} call_id
   * @returns {Promise<any>}
   */
  acceptGroupInvite(call_id) {
    const ptr0 = passStringToWasm0(call_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.voipengine_acceptGroupInvite(this.__wbg_ptr, ptr0, len0);
    return ret;
  }
  /**
   * Answer a retained offer: a 1:1 call or a group invitation. `video` answers a video offer
   * with video; it fails on an audio-only offer.
   * @param {string} call_id
   * @param {boolean} video
   * @param {number | null} [fps]
   * @returns {Promise<any>}
   */
  accept(call_id, video, fps) {
    const val2 = +video;
    const val3 = +(isLikeNone(fps) ? 0 : fps);
    const ptr0 = passStringToWasm0(call_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.voipengine_accept(this.__wbg_ptr, ptr0, len0, val2, !isLikeNone(fps), val3);
    return ret;
  }
  /**
   * Join a call link (token or `https://call.whatsapp.com/<media>/<token>`) of `media`
   * (`audio` or `video`). Resolves once the join request is accepted, possibly into the waiting
   * room; media attaches once admitted.
   * @param {string} link
   * @param {string} media
   * @param {boolean} video
   * @param {number | null} [fps]
   * @returns {Promise<any>}
   */
  callLink(link, media, video, fps) {
    const val3 = +video;
    const val4 = +(isLikeNone(fps) ? 0 : fps);
    let ptr0, len0, ptr1, len1;
    try {
      ptr0 = passStringToWasm0(link, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
      len0 = WASM_VECTOR_LEN;
      ptr1 = passStringToWasm0(media, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
      len1 = WASM_VECTOR_LEN;
    } catch (e) {
      if (ptr1) {
        wasm.__wbindgen_free(ptr1, len1 * 1, 1);
      }
      if (ptr0) {
        wasm.__wbindgen_free(ptr0, len0 * 1, 1);
      }
      throw e;
    }
    const ret = wasm.voipengine_callLink(this.__wbg_ptr, ptr0, len0, ptr1, len1, val3, !isLikeNone(fps), val4);
    return ret;
  }
  /**
   * Place a 1:1 call to `peer` (a PN or LID user jid); `video` makes it a video call.
   * @param {string} peer
   * @param {boolean} video
   * @param {number | null} [fps]
   * @returns {Promise<any>}
   */
  call(peer, video, fps) {
    const val2 = +video;
    const val3 = +(isLikeNone(fps) ? 0 : fps);
    const ptr0 = passStringToWasm0(peer, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.voipengine_call(this.__wbg_ptr, ptr0, len0, val2, !isLikeNone(fps), val3);
    return ret;
  }
  /**
   * Create a reusable call link. Resolves with `{ token, media, url }`.
   * @param {string} media
   * @returns {Promise<any>}
   */
  createCallLink(media) {
    const ptr0 = passStringToWasm0(media, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.voipengine_createCallLink(this.__wbg_ptr, ptr0, len0);
    return ret;
  }
  /**
   * The socket closed: end every call locally and send nothing.
   */
  disconnect() {
    wasm.voipengine_disconnect(this.__wbg_ptr);
  }
  /**
   * Forget a pending offer without answering it.
   * @param {string} call_id
   */
  forget(call_id) {
    const ptr0 = passStringToWasm0(call_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    wasm.voipengine_forget(this.__wbg_ptr, ptr0, len0);
  }
  /**
   * Ring every current member of the WhatsApp group `group`.
   * @param {string} group
   * @param {boolean} video
   * @param {number | null} [fps]
   * @returns {Promise<any>}
   */
  groupCallById(group, video, fps) {
    const val2 = +video;
    const val3 = +(isLikeNone(fps) ? 0 : fps);
    const ptr0 = passStringToWasm0(group, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.voipengine_groupCallById(this.__wbg_ptr, ptr0, len0, val2, !isLikeNone(fps), val3);
    return ret;
  }
  /**
   * Ring `targets` (user jids) in an ad-hoc group call, or with `group` a call bound to that
   * WhatsApp group that rings `targets` only.
   * @param {Array<any>} targets
   * @param {string | null | undefined} group
   * @param {boolean} video
   * @param {number | null} [fps]
   * @returns {Promise<any>}
   */
  groupCall(targets, group, video, fps) {
    const val2 = +video;
    const val3 = +(isLikeNone(fps) ? 0 : fps);
    var ptr0 = isLikeNone(group) ? 0 : passStringToWasm0(group, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    var len0 = WASM_VECTOR_LEN;
    const ret = wasm.voipengine_groupCall(this.__wbg_ptr, targets, ptr0, len0, val2, !isLikeNone(fps), val3);
    return ret;
  }
  /**
   * Feed one inbound `<call>` stanza (binary-encoded). Resolves with
   * `{ ack: 'host' | 'engine', notices, call?, controls }`. With `ack: 'engine'` the engine sent
   * (or deliberately withheld) the ack and the host must not send its own. Offers and group
   * invitations are retained so `accept(callId)` can answer them.
   * @param {Uint8Array | number[]} stanza
   * @returns {Promise<any>}
   */
  ingest(stanza) {
    const ptr0 = passArray8ToWasm0(stanza, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.voipengine_ingest(this.__wbg_ptr, ptr0, len0);
    return ret;
  }
  /**
   * @param {any} host
   */
  constructor(host) {
    const ret = wasm.voipengine_new(host);
    this.__wbg_ptr = ret;
    VoipEngineFinalization.register(this, this.__wbg_ptr, this);
    return this;
  }
  /**
   * Send the early `<preaccept>` for a retained group invitation.
   * @param {string} call_id
   * @returns {Promise<any>}
   */
  preacceptGroupInvite(call_id) {
    const ptr0 = passStringToWasm0(call_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.voipengine_preacceptGroupInvite(this.__wbg_ptr, ptr0, len0);
    return ret;
  }
  /**
   * Look a call link up without joining it.
   * @param {string} link
   * @param {string} media
   * @returns {Promise<any>}
   */
  previewCallLink(link, media) {
    let ptr0, len0, ptr1, len1;
    try {
      ptr0 = passStringToWasm0(link, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
      len0 = WASM_VECTOR_LEN;
      ptr1 = passStringToWasm0(media, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
      len1 = WASM_VECTOR_LEN;
    } catch (e) {
      if (ptr1) {
        wasm.__wbindgen_free(ptr1, len1 * 1, 1);
      }
      if (ptr0) {
        wasm.__wbindgen_free(ptr0, len0 * 1, 1);
      }
      throw e;
    }
    const ret = wasm.voipengine_previewCallLink(this.__wbg_ptr, ptr0, len0, ptr1, len1);
    return ret;
  }
  /**
   * Decline by signaling identifiers alone, for an offer this engine did not retain.
   * @param {string} call_id
   * @param {string} peer
   * @param {string} creator
   * @returns {Promise<any>}
   */
  rejectCall(call_id, peer, creator) {
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
      ptr0 = passStringToWasm0(call_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
      len0 = WASM_VECTOR_LEN;
      ptr1 = passStringToWasm0(peer, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
      len1 = WASM_VECTOR_LEN;
      ptr2 = passStringToWasm0(creator, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
      len2 = WASM_VECTOR_LEN;
    } catch (e) {
      if (ptr2) {
        wasm.__wbindgen_free(ptr2, len2 * 1, 1);
      }
      if (ptr1) {
        wasm.__wbindgen_free(ptr1, len1 * 1, 1);
      }
      if (ptr0) {
        wasm.__wbindgen_free(ptr0, len0 * 1, 1);
      }
      throw e;
    }
    const ret = wasm.voipengine_rejectCall(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2);
    return ret;
  }
  /**
   * Decline a retained offer on every device (1:1 or group).
   * @param {string} call_id
   * @returns {Promise<any>}
   */
  reject(call_id) {
    const ptr0 = passStringToWasm0(call_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.voipengine_reject(this.__wbg_ptr, ptr0, len0);
    return ret;
  }
};
if (Symbol.dispose) VoipEngine.prototype[Symbol.dispose] = VoipEngine.prototype.free;
function install_clocks() {
  wasm.install_clocks();
}
function setVoipLogger(sink, level) {
  const ptr0 = passStringToWasm0(level, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
  const len0 = WASM_VECTOR_LEN;
  wasm.setVoipLogger(isLikeNone(sink) ? 0 : addToExternrefTable0(sink), ptr0, len0);
}
function __wbg_get_imports() {
  const import0 = {
    __proto__: null,
    __wbg___wbindgen_boolean_get_4f1baf9a00be3c74: function(arg0) {
      const v = arg0;
      const ret = typeof v === "boolean" ? v : void 0;
      return isLikeNone(ret) ? 16777215 : ret ? 1 : 0;
    },
    __wbg___wbindgen_debug_string_f249a2a76caa9a55: function(arg0, arg1) {
      const ret = debugString(arg1);
      const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
      const len1 = WASM_VECTOR_LEN;
      getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
      getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
    },
    __wbg___wbindgen_is_function_741ff2bb612836f5: function(arg0) {
      const ret = typeof arg0 === "function";
      return ret;
    },
    __wbg___wbindgen_is_undefined_be5b34249ff1fc15: function(arg0) {
      const ret = arg0 === void 0;
      return ret;
    },
    __wbg___wbindgen_number_get_934b640d0889af78: function(arg0, arg1) {
      const obj = arg1;
      const ret = typeof obj === "number" ? obj : void 0;
      getDataViewMemory0().setFloat64((arg0 >>> 0) + 8 * 1, isLikeNone(ret) ? 0 : ret, true);
      getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, !isLikeNone(ret), true);
    },
    __wbg___wbindgen_string_get_7ce8eee7fd327545: function(arg0, arg1) {
      const obj = arg1;
      const ret = typeof obj === "string" ? obj : void 0;
      var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
      var len1 = WASM_VECTOR_LEN;
      getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
      getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
    },
    __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
      throw new Error(getStringFromWasm0(arg0, arg1));
    },
    __wbg__wbg_cb_unref_09736879a3f67559: function(arg0) {
      arg0._wbg_cb_unref();
    },
    __wbg_apply_bfe2b07b146427e2: function() {
      return handleError(function(arg0, arg1, arg2) {
        const ret = arg0.apply(arg1, arg2);
        return ret;
      }, arguments);
    },
    __wbg_call_275b78b3b6520b92: function() {
      return handleError(function(arg0, arg1, arg2, arg3, arg4) {
        const ret = arg0.call(arg1, arg2, arg3, arg4);
        return ret;
      }, arguments);
    },
    __wbg_call_40b008ba32f73991: function() {
      return handleError(function(arg0, arg1) {
        const ret = arg0.call(arg1);
        return ret;
      }, arguments);
    },
    __wbg_call_a410eb4b59ed5965: function() {
      return handleError(function(arg0, arg1, arg2) {
        const ret = arg0.call(arg1, arg2);
        return ret;
      }, arguments);
    },
    __wbg_call_fc92fee6137d452d: function() {
      return handleError(function(arg0, arg1, arg2, arg3) {
        const ret = arg0.call(arg1, arg2, arg3);
        return ret;
      }, arguments);
    },
    __wbg_clearTimeout_113b1cde814ec762: function(arg0) {
      const ret = clearTimeout(arg0);
      return ret;
    },
    __wbg_from_eac91875c8a5ffa4: function(arg0) {
      const ret = Array.from(arg0);
      return ret;
    },
    __wbg_getRandomValues_8b6f1f663e6f188d: function() {
      return handleError(function(arg0, arg1) {
        globalThis.crypto.getRandomValues(getArrayU8FromWasm0(arg0, arg1));
      }, arguments);
    },
    __wbg_get_2080c49015e35254: function() {
      return handleError(function(arg0, arg1) {
        const ret = Reflect.get(arg0, arg1);
        return ret;
      }, arguments);
    },
    __wbg_get_unchecked_e6325ad374eff861: function(arg0, arg1) {
      const ret = arg0[arg1 >>> 0];
      return ret;
    },
    __wbg_instanceof_Error_74e3cca0c4a69161: function(arg0) {
      let result;
      try {
        result = arg0 instanceof Error;
      } catch (_) {
        result = false;
      }
      const ret = result;
      return ret;
    },
    __wbg_instanceof_Promise_59148c6049d0e3a0: function(arg0) {
      let result;
      try {
        result = arg0 instanceof Promise;
      } catch (_) {
        result = false;
      }
      const ret = result;
      return ret;
    },
    __wbg_instanceof_Uint8Array_d7aeb0dcb3108fea: function(arg0) {
      let result;
      try {
        result = arg0 instanceof Uint8Array;
      } catch (_) {
        result = false;
      }
      const ret = result;
      return ret;
    },
    __wbg_length_186163212ffe79c3: function(arg0) {
      const ret = arg0.length;
      return ret;
    },
    __wbg_length_b03a0fabb109b1e9: function(arg0) {
      const ret = arg0.length;
      return ret;
    },
    __wbg_length_ff9bc46dfee04766: function(arg0) {
      const ret = arg0.length;
      return ret;
    },
    __wbg_message_43d8c8f1d543a349: function(arg0) {
      const ret = arg0.message;
      return ret;
    },
    __wbg_new_37eb45aaf5eeb820: function() {
      const ret = new Array();
      return ret;
    },
    __wbg_new_787b9fb330d55d78: function(arg0, arg1) {
      const ret = new Error(getStringFromWasm0(arg0, arg1));
      return ret;
    },
    __wbg_new_cd4348290afae586: function() {
      const ret = new Object();
      return ret;
    },
    __wbg_new_from_slice_b8daf545a41c6aa0: function(arg0, arg1) {
      const ret = new Uint8Array(getArrayU8FromWasm0(arg0, arg1));
      return ret;
    },
    __wbg_new_from_slice_c8184102bc38811b: function(arg0, arg1) {
      const ret = new Int16Array(getArrayI16FromWasm0(arg0, arg1));
      return ret;
    },
    __wbg_new_typed_e09da9dae6ee5935: function(arg0, arg1) {
      try {
        var state0 = { a: arg0, b: arg1 };
        var cb0 = (arg02, arg12) => {
          const a = state0.a;
          state0.a = 0;
          try {
            return wasm_bindgen_13ee6a147c6270a5___convert__closures_____invoke___js_sys_62c4848bdc3ceed3___Function_fn_wasm_bindgen_13ee6a147c6270a5___JsValue_____wasm_bindgen_13ee6a147c6270a5___sys__Undefined___js_sys_62c4848bdc3ceed3___Function_fn_wasm_bindgen_13ee6a147c6270a5___JsValue_____wasm_bindgen_13ee6a147c6270a5___sys__Undefined_______true_(a, state0.b, arg02, arg12);
          } finally {
            state0.a = a;
          }
        };
        const ret = new Promise(cb0);
        return ret;
      } finally {
        state0.a = 0;
      }
    },
    __wbg_now_463ac581d2fc7ea3: function() {
      const ret = Date.now();
      return ret;
    },
    __wbg_now_99d5322da72327c7: function() {
      const ret = performance.now();
      return ret;
    },
    __wbg_prototypesetcall_13162965d1fe7aa3: function(arg0, arg1, arg2) {
      Uint8Array.prototype.set.call(getArrayU8FromWasm0(arg0, arg1), arg2);
    },
    __wbg_prototypesetcall_f1568f53664f98db: function(arg0, arg1, arg2) {
      Int16Array.prototype.set.call(getArrayI16FromWasm0(arg0, arg1), arg2);
    },
    __wbg_push_c9f4893fc209f768: function(arg0, arg1) {
      const ret = arg0.push(arg1);
      return ret;
    },
    __wbg_queueMicrotask_1e8503a8a690f0a3: function(arg0) {
      const ret = arg0.queueMicrotask;
      return ret;
    },
    __wbg_queueMicrotask_4a1a4d8dd332373b: function(arg0) {
      queueMicrotask(arg0);
    },
    __wbg_reject_334b730b3c00849b: function(arg0) {
      const ret = Promise.reject(arg0);
      return ret;
    },
    __wbg_resolve_dbf78ab4942478b0: function(arg0) {
      const ret = Promise.resolve(arg0);
      return ret;
    },
    __wbg_setTimeout_a60d83bec06b4345: function() {
      return handleError(function(arg0, arg1) {
        const ret = setTimeout(arg0, arg1);
        return ret;
      }, arguments);
    },
    __wbg_set_2793479888329cb6: function() {
      return handleError(function(arg0, arg1, arg2) {
        const ret = Reflect.set(arg0, arg1, arg2);
        return ret;
      }, arguments);
    },
    __wbg_static_accessor_GLOBAL_THIS_003ee833af9699fc: function() {
      const ret = typeof globalThis === "undefined" ? void 0 : globalThis;
      return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
    },
    __wbg_static_accessor_GLOBAL_e4293fb22cbe77da: function() {
      const ret = typeof global === "undefined" ? void 0 : global;
      return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
    },
    __wbg_static_accessor_SELF_53bb20457401453d: function() {
      const ret = typeof self === "undefined" ? void 0 : self;
      return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
    },
    __wbg_static_accessor_WINDOW_b5e0810bfecb7feb: function() {
      const ret = typeof window === "undefined" ? void 0 : window;
      return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
    },
    __wbg_then_656f253a5dd7d8ea: function(arg0, arg1, arg2) {
      const ret = arg0.then(arg1, arg2);
      return ret;
    },
    __wbg_then_7ede85da03ac5cd0: function(arg0, arg1, arg2) {
      const ret = arg0.then(arg1, arg2);
      return ret;
    },
    __wbg_then_e3f7f2d365708be8: function(arg0, arg1) {
      const ret = arg0.then(arg1);
      return ret;
    },
    __wbg_voipcall_new: function(arg0) {
      const ret = VoipCall.__wrap(arg0);
      return ret;
    },
    __wbindgen_generic_0000000000000001: function(arg0, arg1) {
      const ret = makeMutClosure(arg0, arg1, wasm_bindgen_13ee6a147c6270a5___convert__closures_____invoke___wasm_bindgen_13ee6a147c6270a5___JsValue__core_d941ad8722425d2e___result__Result_____wasm_bindgen_13ee6a147c6270a5___JsError___true_);
      return ret;
    },
    __wbindgen_generic_0000000000000002: function(arg0, arg1) {
      const ret = makeMutClosure(arg0, arg1, wasm_bindgen_13ee6a147c6270a5___convert__closures_____invoke___wasm_bindgen_13ee6a147c6270a5___JsValue______true_);
      return ret;
    },
    __wbindgen_generic_0000000000000003: function(arg0, arg1) {
      const ret = makeMutClosure(arg0, arg1, wasm_bindgen_13ee6a147c6270a5___convert__closures_____invoke_______true_);
      return ret;
    },
    __wbindgen_generic_0000000000000004: function(arg0) {
      const ret = arg0;
      return ret;
    },
    __wbindgen_generic_0000000000000005: function(arg0, arg1) {
      const ret = getStringFromWasm0(arg0, arg1);
      return ret;
    },
    __wbindgen_init_externref_table: function() {
      const table = wasm.__wbindgen_externrefs;
      table.set(0, void 0);
      table.set(1024, void 0);
      table.set(1025, null);
      table.set(1026, true);
      table.set(1027, false);
    }
  };
  return {
    __proto__: null,
    "./baileys_voip_bg.js": import0
  };
}
function wasm_bindgen_13ee6a147c6270a5___convert__closures_____invoke_______true_(arg0, arg1) {
  wasm.wasm_bindgen_13ee6a147c6270a5___convert__closures_____invoke_______true_(arg0, arg1);
}
function wasm_bindgen_13ee6a147c6270a5___convert__closures_____invoke___wasm_bindgen_13ee6a147c6270a5___JsValue______true_(arg0, arg1, arg2) {
  wasm.wasm_bindgen_13ee6a147c6270a5___convert__closures_____invoke___wasm_bindgen_13ee6a147c6270a5___JsValue______true_(arg0, arg1, arg2);
}
function wasm_bindgen_13ee6a147c6270a5___convert__closures_____invoke___wasm_bindgen_13ee6a147c6270a5___JsValue__core_d941ad8722425d2e___result__Result_____wasm_bindgen_13ee6a147c6270a5___JsError___true_(arg0, arg1, arg2) {
  const ret = wasm.wasm_bindgen_13ee6a147c6270a5___convert__closures_____invoke___wasm_bindgen_13ee6a147c6270a5___JsValue__core_d941ad8722425d2e___result__Result_____wasm_bindgen_13ee6a147c6270a5___JsError___true_(arg0, arg1, arg2);
  if (ret[1]) {
    throw takeFromExternrefTable0(ret[0]);
  }
}
function wasm_bindgen_13ee6a147c6270a5___convert__closures_____invoke___js_sys_62c4848bdc3ceed3___Function_fn_wasm_bindgen_13ee6a147c6270a5___JsValue_____wasm_bindgen_13ee6a147c6270a5___sys__Undefined___js_sys_62c4848bdc3ceed3___Function_fn_wasm_bindgen_13ee6a147c6270a5___JsValue_____wasm_bindgen_13ee6a147c6270a5___sys__Undefined_______true_(arg0, arg1, arg2, arg3) {
  wasm.wasm_bindgen_13ee6a147c6270a5___convert__closures_____invoke___js_sys_62c4848bdc3ceed3___Function_fn_wasm_bindgen_13ee6a147c6270a5___JsValue_____wasm_bindgen_13ee6a147c6270a5___sys__Undefined___js_sys_62c4848bdc3ceed3___Function_fn_wasm_bindgen_13ee6a147c6270a5___JsValue_____wasm_bindgen_13ee6a147c6270a5___sys__Undefined_______true_(arg0, arg1, arg2, arg3);
}
var VoipCallFinalization = typeof FinalizationRegistry === "undefined" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((ptr) => wasm.__wbg_voipcall_free(ptr, 1));
var VoipEngineFinalization = typeof FinalizationRegistry === "undefined" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((ptr) => wasm.__wbg_voipengine_free(ptr, 1));
function addToExternrefTable0(obj) {
  const idx = wasm.__externref_table_alloc();
  wasm.__wbindgen_externrefs.set(idx, obj);
  return idx;
}
var CLOSURE_DTORS = typeof FinalizationRegistry === "undefined" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((state) => wasm.__wbindgen_destroy_closure(state.a, state.b));
function debugString(val) {
  switch (typeof val) {
    // primitive types
    case "number":
    case "boolean":
    case "undefined":
      return `${val}`;
    case "string":
      return JSON.stringify(val);
    case "bigint":
      return `${val}n`;
    case "symbol":
      return val.description !== void 0 ? `Symbol(${val.description})` : "Symbol";
    case "function":
      return typeof val.name === "string" && val.name !== "" ? `Function(${val.name})` : "Function";
    case "object": {
      if (val === null) {
        return "null";
      }
      if (Array.isArray(val)) {
        return "[" + Array.from(val, debugString).join(", ") + "]";
      }
      if (val instanceof Error) {
        return `${val.name}: ${val.message}
${val.stack}`;
      }
      const toStringOutput = toString.call(val);
      const className = /\[object ([^\]]+)\]/.exec(toStringOutput)?.[1];
      if (className === void 0) {
        return toStringOutput;
      }
      if (className === "Object") {
        try {
          return "Object(" + JSON.stringify(val) + ")";
        } catch (_) {
          return "Object";
        }
      }
      return className;
    }
  }
}
function getArrayI16FromWasm0(ptr, len) {
  ptr = ptr >>> 0;
  return getInt16ArrayMemory0().subarray(ptr / 2, ptr / 2 + len);
}
function getArrayU8FromWasm0(ptr, len) {
  ptr = ptr >>> 0;
  return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}
var cachedDataViewMemory0 = null;
function getDataViewMemory0() {
  if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || cachedDataViewMemory0.buffer.detached === void 0 && cachedDataViewMemory0.buffer !== wasm.memory.buffer) {
    cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
  }
  return cachedDataViewMemory0;
}
var cachedInt16ArrayMemory0 = null;
function getInt16ArrayMemory0() {
  if (cachedInt16ArrayMemory0 === null || cachedInt16ArrayMemory0.byteLength === 0) {
    cachedInt16ArrayMemory0 = new Int16Array(wasm.memory.buffer);
  }
  return cachedInt16ArrayMemory0;
}
function getStringFromWasm0(ptr, len) {
  ptr = ptr >>> 0;
  return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}
var cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
  if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
    cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
  }
  return cachedUint8ArrayMemory0;
}
function handleError(f, args) {
  try {
    return f.apply(this, args);
  } catch (e) {
    const idx = addToExternrefTable0(e);
    wasm.__wbindgen_exn_store(idx);
  }
}
function isLikeNone(x) {
  return x === void 0 || x === null;
}
function makeMutClosure(arg0, arg1, f) {
  const state = { a: arg0, b: arg1, cnt: 1 };
  const real = (...args) => {
    state.cnt++;
    const a = state.a;
    state.a = 0;
    try {
      return f(a, state.b, ...args);
    } finally {
      state.a = a;
      real._wbg_cb_unref();
    }
  };
  real._wbg_cb_unref = () => {
    if (--state.cnt === 0) {
      wasm.__wbindgen_destroy_closure(state.a, state.b);
      state.a = 0;
      CLOSURE_DTORS.unregister(state);
    }
  };
  CLOSURE_DTORS.register(real, state, state);
  return real;
}
function passArray8ToWasm0(arg, malloc) {
  const ptr = malloc(arg.length * 1, 1) >>> 0;
  getUint8ArrayMemory0().set(arg, ptr / 1);
  WASM_VECTOR_LEN = arg.length;
  return ptr;
}
function passStringToWasm0(arg, malloc, realloc) {
  if (realloc === void 0) {
    const buf = cachedTextEncoder.encode(arg);
    const ptr2 = malloc(buf.length, 1) >>> 0;
    getUint8ArrayMemory0().subarray(ptr2, ptr2 + buf.length).set(buf);
    WASM_VECTOR_LEN = buf.length;
    return ptr2;
  }
  let len = arg.length;
  let ptr = malloc(len, 1) >>> 0;
  const mem = getUint8ArrayMemory0();
  let offset = 0;
  for (; offset < len; offset++) {
    const code = arg.charCodeAt(offset);
    if (code > 127) break;
    mem[ptr + offset] = code;
  }
  if (offset !== len) {
    if (offset !== 0) {
      arg = arg.slice(offset);
    }
    ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
    const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
    const ret = cachedTextEncoder.encodeInto(arg, view);
    offset += ret.written;
    ptr = realloc(ptr, len, offset, 1) >>> 0;
  }
  WASM_VECTOR_LEN = offset;
  return ptr;
}
function takeFromExternrefTable0(idx) {
  const value = wasm.__wbindgen_externrefs.get(idx);
  wasm.__externref_table_dealloc(idx);
  return value;
}
var cachedTextDecoder = new TextDecoder("utf-8", { ignoreBOM: true });
cachedTextDecoder.decode();
var MAX_SAFARI_DECODE_BYTES = 2146435072;
var numBytesDecoded = 0;
function decodeText(bytes) {
  numBytesDecoded += bytes.length;
  if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
    cachedTextDecoder = new TextDecoder("utf-8", { ignoreBOM: true });
    cachedTextDecoder.decode();
    numBytesDecoded = bytes.length;
  }
  return cachedTextDecoder.decode(bytes);
}
var cachedTextEncoder = new TextEncoder();
if (!("encodeInto" in cachedTextEncoder)) {
  cachedTextEncoder.encodeInto = function(arg, view) {
    const buf = cachedTextEncoder.encode(arg);
    view.set(buf);
    return {
      read: arg.length,
      written: buf.length
    };
  };
}
var WASM_VECTOR_LEN = 0;
var wasmModule;
var wasmInstance;
var wasm;
function __wbg_finalize_init(instance, module) {
  wasmInstance = instance;
  wasm = instance.exports;
  wasmModule = module;
  cachedDataViewMemory0 = null;
  cachedInt16ArrayMemory0 = null;
  cachedUint8ArrayMemory0 = null;
  wasm.__wbindgen_start();
  return wasm;
}
async function __wbg_load(module, imports) {
  if (typeof Response === "function" && module instanceof Response) {
    if (!module.ok) {
      throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
    }
    if (typeof WebAssembly.instantiateStreaming === "function") {
      try {
        return await WebAssembly.instantiateStreaming(module, imports);
      } catch (e) {
        const validResponse = expectedResponseType(module.type);
        if (validResponse && module.headers.get("Content-Type") !== "application/wasm") {
          console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);
        } else {
          throw e;
        }
      }
    }
    const bytes = await module.arrayBuffer();
    return await WebAssembly.instantiate(bytes, imports);
  } else {
    const instance = await WebAssembly.instantiate(module, imports);
    if (instance instanceof WebAssembly.Instance) {
      return { instance, module };
    } else {
      return instance;
    }
  }
  function expectedResponseType(type) {
    switch (type) {
      case "basic":
      case "cors":
      case "default":
        return true;
    }
    return false;
  }
}
function initSync(module) {
  if (wasm !== void 0) return wasm;
  if (module !== void 0) {
    if (Object.getPrototypeOf(module) === Object.prototype) {
      ({ module } = module);
    } else {
      console.warn("using deprecated parameters for `initSync()`; pass a single object instead");
    }
  }
  const imports = __wbg_get_imports();
  if (!(module instanceof WebAssembly.Module)) {
    module = new WebAssembly.Module(module);
  }
  const instance = new WebAssembly.Instance(module, imports);
  return __wbg_finalize_init(instance, module);
}
var __wbg_init_promise;
async function __wbg_init(module_or_path) {
  if (wasm !== void 0) return wasm;
  if (__wbg_init_promise === void 0) {
    __wbg_init_promise = __wbg_init_once(module_or_path);
    __wbg_init_promise.catch(() => {
      __wbg_init_promise = void 0;
    });
  }
  return __wbg_init_promise;
}
async function __wbg_init_once(module_or_path) {
  if (module_or_path !== void 0) {
    if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
      ({ module_or_path } = module_or_path);
    } else {
      console.warn("using deprecated parameters for the initialization function; pass a single object instead");
    }
  }
  if (module_or_path === void 0) {
    module_or_path = new URL("voip_engine.wasm", import.meta.url);
  }
  const imports = __wbg_get_imports();
  if (typeof module_or_path === "string" || typeof Request === "function" && module_or_path instanceof Request || typeof URL === "function" && module_or_path instanceof URL) {
    module_or_path = fetch(module_or_path);
  }
  const { instance, module } = await __wbg_load(await module_or_path, imports);
  return __wbg_finalize_init(instance, module);
}

// dist/wasm.js
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
function forwardEngineLogs(wasm2, logger) {
  if (!logger)
    return wasm2.setVoipLogger(void 0, "silent");
  const target = logger.child?.({ module: "baileys-voip" }) ?? logger;
  wasm2.setVoipLogger((level, origin, message) => {
    target[level]?.({ target: origin }, message);
  }, logger.level ?? "info");
}
var ready;
function loadEngine() {
  if (ready)
    return ready;
  const loading = (async () => {
    const wasmPath = fileURLToPath(new URL("./voip_engine.wasm", import.meta.url));
    initSync({ module: readFileSync(wasmPath) });
    return baileys_voip_exports;
  })();
  ready = loading;
  loading.catch(() => {
    if (ready === loading)
      ready = void 0;
  });
  return loading;
}

// dist/manager.js
var IncomingCall = class {
  manager;
  wire;
  /** @internal */
  constructor(manager, wire) {
    this.manager = manager;
    this.wire = wire;
  }
  get id() {
    return this.wire.action.call_id;
  }
  /** The caller's device jid (for a group invitation, the inviting device). */
  get from() {
    return this.wire.from;
  }
  /** The caller's user jid (LID or PN); for a group call, who started it. */
  get caller() {
    return this.wire.action.call_creator;
  }
  /** The caller's phone number jid, when WhatsApp shared it. */
  get callerPn() {
    return this.wire.action.caller_pn;
  }
  /** The caller's push name, when present. */
  get name() {
    return this.wire.notify;
  }
  /** True for a video call. Answer with `accept({ video: true })` to send video back. */
  get isVideo() {
    return this.wire.action.is_video ?? false;
  }
  /** True for a group call or an invitation into one. */
  get isGroup() {
    return !!(this.wire.action.is_group || this.wire.action.group_jid || this.wire.group);
  }
  /** The WhatsApp group the call belongs to, if any. */
  get groupJid() {
    return this.wire.action.group_jid ?? this.wire.group?.groupJid;
  }
  /** Who is in the group call already, from the roster the offer carried. */
  get participants() {
    return this.wire.group?.participants ?? [];
  }
  /**
   * Answers and resolves with the call, in `Connecting` and then `Active`. With `video` a video
   * call is answered with video; it fails for a voice call.
   */
  accept(options = {}) {
    return this.manager.accept(this, options);
  }
  /** Declines the call on every device. */
  reject() {
    return this.manager.reject(this.id, this.from, this.caller);
  }
};
function linkMedia(link) {
  const match = /^https:\/\/(?:call(?:\.[a-z0-9.-]+)?\.whatsapp\.com|web\.whatsapp\.com\/call)\/(voice|audio|video)\//i.exec(link.trim());
  if (!match)
    return void 0;
  return match[1].toLowerCase() === "video" ? "video" : "audio";
}
var CallManager = class extends EventEmitter5 {
  sock;
  engine;
  calls = /* @__PURE__ */ new Map();
  pending = /* @__PURE__ */ new Map();
  /** Ringing calls an `accept()` is in flight for. */
  accepting = /* @__PURE__ */ new Set();
  destroyed = false;
  untap;
  onConnection;
  onCallEvent;
  queue = Promise.resolve();
  ready;
  /**
   * @internal Use `createCallManager`. `createEngine` replaces the WASM engine in tests.
   */
  constructor(sock, options = {}, createEngine) {
    super();
    this.sock = sock;
    const host = createVoipHost(sock, options.dialRelay ?? createNodeDatachannelDialer());
    const engine = createEngine ? Promise.resolve().then(() => createEngine(host)) : loadEngine().then((wasm2) => {
      forwardEngineLogs(wasm2, sock.logger);
      return new wasm2.VoipEngine(host);
    });
    this.ready = engine.then((created) => this.engine = created);
    this.ready.catch((error) => this.reportError(error));
    this.untap = tapCallStanzas(sock, (stanza) => {
      const decision = this.queue.then(() => this.ingest(stanza), () => this.ingest(stanza));
      const settled = decision.catch((error) => {
        this.reportError(error);
        return "baileys";
      });
      this.queue = settled;
      return settled;
    });
    this.onConnection = (update) => {
      if (update.connection !== "close")
        return;
      for (const call of this.calls.values())
        call.connectionLost();
      this.pending.clear();
      this.engine?.disconnect();
    };
    this.onCallEvent = (events) => {
      for (const event of events) {
        if (event.status === "ringing")
          this.calls.get(event.id)?.ringing();
      }
    };
    sock.ev.on("connection.update", this.onConnection);
    sock.ev.on("call", this.onCallEvent);
  }
  /** Calls currently set up or in progress, by call id. */
  get active() {
    return this.calls;
  }
  /** Calls ringing on this device, by call id. */
  get ringing() {
    return this.pending;
  }
  get(callId) {
    return this.calls.get(callId);
  }
  /**
   * Calls `jid` (a PN or LID user jid). Resolves once the offer was sent, with the call in
   * `Offering`; wait for `Active` with `entersState(call, CallStatus.Active, 30_000)`.
   */
  async place(jid, options = {}) {
    const engine = await this.ready;
    return this.track(engine.call(jid, !!options.video, options.fps), "outgoing", "direct", options);
  }
  /**
   * Starts a group call. `targets` is either a list of user jids (two or more, or one with
   * `options.group`) or a group jid (`...@g.us`), which rings every member of that group.
   */
  async placeGroupCall(targets, options = {}) {
    const engine = await this.ready;
    const video = !!options.video;
    const placing = typeof targets === "string" ? engine.groupCallById(targets, video, options.fps) : engine.groupCall(targets, options.group, video, options.fps);
    return this.track(placing, "outgoing", "group", options);
  }
  /**
   * Joins a call link (`https://call.whatsapp.com/<media>/<token>` or the bare token). Resolves
   * once WhatsApp accepted the join, in `Waiting` while an admin has to admit you, then `Active`.
   */
  async joinCallLink(link, options = {}) {
    const engine = await this.ready;
    const media = linkMedia(link) ?? options.media ?? (options.video ? "video" : "audio");
    return this.track(engine.callLink(link, media, !!options.video, options.fps), "outgoing", "group", options);
  }
  /** Creates a reusable call link. */
  async createCallLink(media = "audio") {
    const engine = await this.ready;
    return await engine.createCallLink(media);
  }
  /** Looks a call link up without joining it: who made it and whether it has a waiting room. */
  async previewCallLink(link, media) {
    const engine = await this.ready;
    return await engine.previewCallLink(link, linkMedia(link) ?? media ?? "audio");
  }
  /** @internal */
  async accept(incoming, options) {
    const engine = await this.ready;
    if (!this.pending.has(incoming.id) || this.accepting.has(incoming.id)) {
      throw new Error(`Call ${incoming.id} is not ringing`);
    }
    if (options.video && !incoming.isVideo) {
      throw new Error(`Call ${incoming.id} is a voice call; answer it without video, then startVideo()`);
    }
    this.accepting.add(incoming.id);
    try {
      const call = await this.track(engine.accept(incoming.id, !!options.video, options.fps), "incoming", incoming.isGroup ? "group" : "direct", options);
      this.pending.delete(incoming.id);
      return call;
    } catch (error) {
      this.pending.delete(incoming.id);
      throw error;
    } finally {
      this.accepting.delete(incoming.id);
    }
  }
  /** @internal */
  async reject(callId, from, creator) {
    const engine = await this.ready;
    if (this.accepting.has(callId))
      throw new Error(`Call ${callId} is being accepted`);
    const retained = this.pending.delete(callId);
    if (retained) {
      await engine.reject(callId);
    } else {
      await engine.rejectCall(callId, from, creator);
    }
  }
  /** Hangs up every call and stops listening to the socket. */
  async destroy() {
    this.destroyed = true;
    this.untap();
    this.sock.ev.off("connection.update", this.onConnection);
    this.sock.ev.off("call", this.onCallEvent);
    await Promise.allSettled([...this.calls.values()].map((call) => call.hangup()));
    this.pending.clear();
    this.engine?.disconnect();
  }
  /** Emits `error` when someone listens, otherwise logs through the socket's logger. */
  reportError(error) {
    if (this.listenerCount("error"))
      this.emit("error", error);
    else
      this.sock.logger?.error({ err: error }, "baileys-voip: call handling failed");
  }
  async track(creating, direction, kind, options) {
    const created = await creating;
    if (this.destroyed) {
      await created.terminate().catch(() => {
      });
      throw new Error("CallManager was destroyed");
    }
    const call = new Call(created, direction, { kind, video: !!options.video });
    this.calls.set(call.id, call);
    call.on("ended", () => this.calls.delete(call.id));
    call.refresh();
    return call;
  }
  async ingest(stanza) {
    const engine = await this.ready;
    const ingested = await engine.ingest(stanza);
    const ack = ingested.ack === "engine" ? "handled" : "baileys";
    if (this.destroyed)
      return ack;
    const noticed = /* @__PURE__ */ new Set();
    for (const notice of ingested.notices) {
      noticed.add(notice.call_id);
      this.announce(() => this.notice(notice));
    }
    const { call } = ingested;
    if (call)
      this.announce(() => this.dispatch(call, noticed));
    for (const control of ingested.controls)
      this.announce(() => this.dispatch(control, noticed));
    return ack;
  }
  announce(deliver) {
    try {
      deliver();
    } catch (error) {
      this.reportError(error);
    }
  }
  notice(notice) {
    this.pending.delete(notice.call_id);
    const info = { from: notice.from, timestamp: notice.timestamp };
    if (notice.type === "missed")
      this.emit("missed", notice.call_id, notice.reason, info);
    else
      this.emit("endedElsewhere", notice.call_id, notice.outcome, info);
  }
  dispatch(wire, noticed) {
    const action = wire.action;
    const call = this.calls.get(action.call_id);
    if (call) {
      call.signal(action);
      return;
    }
    switch (action.type) {
      case "offer": {
        if (wire.offline)
          return;
        const incoming = new IncomingCall(this, wire);
        this.pending.set(action.call_id, incoming);
        this.emit("incoming", incoming);
        return;
      }
      case "offer_notice":
        this.emit("groupCallNotice", {
          callId: action.call_id,
          creator: action.call_creator,
          from: wire.from,
          isVideo: !!action.is_video,
          isGroup: !!action.is_group
        });
        return;
      case "terminate":
      case "reject":
        if (this.pending.delete(action.call_id) && !noticed.has(action.call_id)) {
          this.emit("missed", action.call_id, action.reason ?? "remote", { from: wire.from, timestamp: wire.timestamp });
        }
    }
  }
};
function createCallManager(sock, options) {
  return new CallManager(sock, options);
}

// dist/player.js
import { EventEmitter as EventEmitter6 } from "node:events";
var AudioPlayerStatus;
(function(AudioPlayerStatus2) {
  AudioPlayerStatus2["Idle"] = "idle";
  AudioPlayerStatus2["Buffering"] = "buffering";
  AudioPlayerStatus2["Playing"] = "playing";
  AudioPlayerStatus2["Paused"] = "paused";
  AudioPlayerStatus2["AutoPaused"] = "autopaused";
})(AudioPlayerStatus || (AudioPlayerStatus = {}));
var MAX_LAG_FRAMES2 = 3;
var AudioPlayer = class extends EventEmitter6 {
  current = { status: AudioPlayerStatus.Idle };
  sinks = /* @__PURE__ */ new Set();
  noSubscriber;
  timer;
  /** A tick is running; a listener it notifies must not start another one inside it. */
  /** The frame read just before a Playing listener paused, delivered first on unpause. */
  held;
  ticking = false;
  nextTick = 0;
  constructor(options = {}) {
    super();
    this.noSubscriber = options.behaviors?.noSubscriber ?? "pause";
  }
  get state() {
    return this.current;
  }
  /** Calls subscribed to this player that are connected and receiving audio. */
  get playable() {
    return [...this.sinks].filter((sink) => sink.ready()).length;
  }
  /** Starts `resource`, replacing whatever was playing. */
  play(resource) {
    if (resource.ended)
      throw new Error("Cannot play a resource that has already ended");
    if (this.current.status !== AudioPlayerStatus.Idle && this.current.resource !== resource) {
      this.current.resource.destroy();
    }
    this.setState({
      status: resource.readable ? AudioPlayerStatus.Playing : AudioPlayerStatus.Buffering,
      resource
    });
    this.start();
  }
  pause() {
    if (this.current.status !== AudioPlayerStatus.Playing && this.current.status !== AudioPlayerStatus.Buffering) {
      return false;
    }
    this.setState({ status: AudioPlayerStatus.Paused, resource: this.current.resource });
    return true;
  }
  unpause() {
    if (this.current.status !== AudioPlayerStatus.Paused && this.current.status !== AudioPlayerStatus.AutoPaused) {
      return false;
    }
    this.setState({ status: AudioPlayerStatus.Playing, resource: this.current.resource });
    this.start();
    return true;
  }
  /** Stops and goes idle. Returns false when already idle. */
  stop() {
    if (this.current.status === AudioPlayerStatus.Idle)
      return false;
    this.current.resource.destroy();
    this.setState({ status: AudioPlayerStatus.Idle });
    return true;
  }
  /** @internal */
  subscribe(sink) {
    this.sinks.add(sink);
    if (this.current.status === AudioPlayerStatus.AutoPaused && sink.ready())
      this.unpause();
  }
  /** @internal */
  unsubscribe(sink) {
    this.sinks.delete(sink);
  }
  setState(next) {
    const previous = this.current;
    this.current = next;
    if (this.held && (next.status === AudioPlayerStatus.Idle || next.resource !== this.held.resource)) {
      this.held = void 0;
    }
    if (next.status === AudioPlayerStatus.Idle)
      this.halt();
    if (previous.status !== next.status || "resource" in previous && "resource" in next && previous.resource !== next.resource) {
      this.emit("stateChange", previous, next);
      if (this.current === next)
        this.emit(next.status, previous, next);
    }
  }
  /** Whether `resource` still plays, after listeners notified of a transition had their say. */
  isPlaying(resource) {
    return this.current.status === AudioPlayerStatus.Playing && this.current.resource === resource;
  }
  start() {
    if (this.timer || this.ticking)
      return;
    this.nextTick = performance.now();
    this.tick();
  }
  halt() {
    clearTimeout(this.timer);
    this.timer = void 0;
  }
  tick = () => {
    this.timer = void 0;
    this.ticking = true;
    try {
      this.step();
    } catch (error) {
      this.stop();
      if (this.listenerCount("error"))
        this.emit("error", error);
    } finally {
      this.ticking = false;
    }
    if (this.timer || this.current.status === AudioPlayerStatus.Idle)
      return;
    const now = performance.now();
    this.nextTick += FRAME_MS;
    if (now - this.nextTick > MAX_LAG_FRAMES2 * FRAME_MS)
      this.nextTick = now + FRAME_MS;
    this.timer = setTimeout(this.tick, Math.max(0, this.nextTick - now));
  };
  step() {
    const state = this.current;
    if (state.status === AudioPlayerStatus.Idle)
      return;
    const { resource } = state;
    const ready2 = [...this.sinks].filter((sink) => sink.ready());
    if (state.status === AudioPlayerStatus.AutoPaused && ready2.length) {
      this.setState({ status: AudioPlayerStatus.Playing, resource });
      return;
    }
    if (!ready2.length && (state.status === AudioPlayerStatus.Playing || state.status === AudioPlayerStatus.Buffering)) {
      if (this.noSubscriber === "stop") {
        this.stop();
        return;
      }
      if (this.noSubscriber === "pause") {
        this.setState({ status: AudioPlayerStatus.AutoPaused, resource });
        return;
      }
    }
    if (state.status === AudioPlayerStatus.Paused || state.status === AudioPlayerStatus.AutoPaused)
      return;
    let frame = this.held?.resource === resource ? this.held.frame : void 0;
    this.held = void 0;
    if (!frame) {
      if (resource.ended) {
        this.setState({ status: AudioPlayerStatus.Idle });
        return;
      }
      frame = resource.read();
      if (!frame) {
        if (state.status !== AudioPlayerStatus.Buffering)
          this.setState({ status: AudioPlayerStatus.Buffering, resource });
        return;
      }
    }
    if (state.status === AudioPlayerStatus.Buffering) {
      this.setState({ status: AudioPlayerStatus.Playing, resource });
      if (!this.isPlaying(resource)) {
        if (this.current.status !== AudioPlayerStatus.Idle && this.current.resource === resource) {
          this.held = { resource, frame };
        }
        return;
      }
    }
    for (const sink of ready2)
      if (this.sinks.has(sink))
        sink.writeFrame(frame);
  }
};
function createAudioPlayer(options) {
  return new AudioPlayer(options);
}

// dist/resource.js
import { spawn as spawn2 } from "node:child_process";
import { createReadStream as createReadStream2 } from "node:fs";
import { PassThrough as PassThrough2 } from "node:stream";
var StreamType;
(function(StreamType2) {
  StreamType2["Raw"] = "raw";
  StreamType2["Arbitrary"] = "arbitrary";
})(StreamType || (StreamType = {}));
var AudioResource = class {
  metadata;
  /** Milliseconds played so far. */
  playbackDuration = 0;
  volume;
  frames = [];
  splitter = new FrameSplitter();
  sourceEnded = false;
  /** Why the input stopped early, when it did (for example FFmpeg missing or a bad file). */
  error;
  stream;
  constructor(stream, options) {
    this.metadata = options.metadata;
    this.stream = stream;
    if (options.inlineVolume) {
      this.volume = {
        volume: 1,
        setVolume(volume) {
          this.volume = Math.max(0, volume);
        }
      };
    }
    stream.on("data", (chunk) => {
      for (const frame of this.splitter.push(chunk))
        this.frames.push(frame);
      if (this.frames.length > 32)
        stream.pause();
    });
    stream.once("end", () => {
      const last = this.splitter.flush();
      if (last)
        this.frames.push(last);
      this.sourceEnded = true;
    });
    stream.once("error", (error) => {
      this.sourceEnded = true;
      this.error = error;
    });
    stream.once("close", () => {
      this.sourceEnded = true;
    });
  }
  /** True once every frame was read. */
  get ended() {
    return this.sourceEnded && this.frames.length === 0;
  }
  /** True when at least one frame is ready. */
  get readable() {
    return this.frames.length > 0;
  }
  /** @internal The next frame, or undefined when none is buffered yet. */
  read() {
    const frame = this.frames.shift();
    if (this.frames.length < 8 && this.stream.isPaused())
      this.stream.resume();
    if (!frame)
      return void 0;
    this.playbackDuration += FRAME_MS;
    const gain = this.volume?.volume ?? 1;
    if (gain !== 1) {
      for (let i = 0; i < frame.length; i++)
        frame[i] = Math.max(-32768, Math.min(32767, Math.round(frame[i] * gain)));
    }
    return frame;
  }
  /** @internal */
  destroy() {
    this.stream.destroy();
  }
};
function ffmpegPath2() {
  return process.env.FFMPEG_PATH ?? "ffmpeg";
}
function transcode(input) {
  const ffmpeg = spawn2(ffmpegPath2(), [
    "-hide_banner",
    "-loglevel",
    "error",
    "-i",
    typeof input === "string" ? input : "pipe:0",
    "-f",
    "s16le",
    "-ar",
    String(SAMPLE_RATE),
    "-ac",
    "1",
    "pipe:1"
  ], { stdio: ["pipe", "pipe", "inherit"] });
  const output = new PassThrough2();
  ffmpeg.stdout.pipe(output, { end: false });
  ffmpeg.once("close", (code, signal) => {
    if (code === 0)
      output.end();
    else
      output.destroy(new Error(`FFmpeg exited with ${code ?? signal}`));
  });
  ffmpeg.once("error", (error) => output.destroy(error));
  ffmpeg.stdin.on("error", () => {
  });
  if (typeof input !== "string") {
    input.on("error", (error) => output.destroy(error));
    input.pipe(ffmpeg.stdin);
  } else {
    ffmpeg.stdin.end();
  }
  output.once("close", () => {
    if (typeof input !== "string") {
      input.unpipe(ffmpeg.stdin);
      input.destroy();
    }
    if (ffmpeg.exitCode === null)
      ffmpeg.kill("SIGKILL");
  });
  return output;
}
function createAudioResource(input, options = {}) {
  const type = options.inputType ?? StreamType.Arbitrary;
  let stream;
  if (type === StreamType.Raw) {
    stream = typeof input === "string" ? createReadStream2(input) : input;
  } else {
    stream = transcode(input);
  }
  return new AudioResource(stream, { inlineVolume: options.inlineVolume, metadata: options.metadata });
}

// dist/util.js
import { once } from "node:events";
async function entersState(target, status, timeoutOrSignal) {
  if (target.state.status === status)
    return target;
  if (typeof timeoutOrSignal !== "number") {
    await once(target, status, { signal: timeoutOrSignal });
    return target;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException("The operation was aborted due to timeout", "TimeoutError")), timeoutOrSignal);
  try {
    await once(target, status, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
  return target;
}

// dist/relay/browser.js
function createBrowserDatachannelDialer(options = {}) {
  return (endpoint, events) => {
    let peer;
    return openRelay(events, options, async (connection) => {
      if (typeof RTCPeerConnection === "undefined") {
        connection.fail("RTCPeerConnection is unavailable in this environment");
        return;
      }
      const pc = new RTCPeerConnection();
      peer = pc;
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed")
          connection.fail("Relay peer connection failed");
        if (pc.connectionState === "closed")
          connection.close();
      };
      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === "failed")
          connection.fail("Relay ICE connection failed");
      };
      const channel = pc.createDataChannel(RELAY_CHANNEL_LABEL, { ...RELAY_CHANNEL_OPTIONS, ordered: false });
      channel.binaryType = "arraybuffer";
      channel.onopen = () => {
        connection.open((packet) => {
          if (channel.readyState !== "open")
            return;
          const bytes = packet.buffer instanceof ArrayBuffer ? new Uint8Array(packet.buffer, packet.byteOffset, packet.byteLength) : Uint8Array.from(packet);
          try {
            channel.send(bytes);
          } catch (error) {
            if (channel.readyState === "open")
              throw error;
          }
        }, () => channel.bufferedAmount);
      };
      channel.onclose = connection.close;
      channel.onerror = () => connection.fail("Relay data channel failed");
      channel.onmessage = ({ data }) => {
        if (data instanceof ArrayBuffer)
          connection.packet(new Uint8Array(data));
      };
      const offer = await pc.createOffer();
      if (connection.closed)
        return;
      if (!offer.sdp)
        throw new Error("Missing relay offer SDP");
      await pc.setLocalDescription(offer);
      if (connection.closed)
        return;
      await pc.setRemoteDescription({ type: "answer", sdp: buildRelayAnswerSdp(offer.sdp, endpoint) });
    }, () => peer?.close());
  };
}

// entry.js
function setupVoip(sock, { audio = "./f.mp3", record = false, onIncoming } = {}) {
  const calls = createCallManager(sock);
  calls.on("incoming", async (offer) => {
    try {
      if (onIncoming && await onIncoming(offer) === false) return;
      const call = await offer.accept();
      await entersState(call, CallStatus.Active, 3e4);
      const player = createAudioPlayer();
      call.subscribe(player);
      player.play(createAudioResource(audio));
      if (record) call.receiver.subscribe(call.peer).pipe(createWriteStream(`${call.id}.s16le`));
    } catch (e) {
      console.error("Call error:", e);
    }
  });
  return calls;
}
export {
  AnnexBSplitter,
  AudioPlayer,
  AudioPlayerStatus,
  AudioResource,
  Call,
  CallManager,
  CallReceiver,
  CallStatus,
  FRAME_MS,
  FRAME_SAMPLES,
  IncomingCall,
  NalUnitType,
  SAMPLE_RATE,
  SpeakingMap,
  StreamType,
  VIDEO_CLOCK_RATE,
  VIDEO_CODEC,
  VideoPlayer,
  VideoPlayerStatus,
  VideoReceiver,
  VideoResource,
  VideoStreamType,
  createAudioPlayer,
  createAudioResource,
  createBrowserDatachannelDialer,
  createCallManager,
  createNodeDatachannelDialer,
  createVideoFileWriter,
  createVideoPlayer,
  createVideoResource,
  entersState,
  joinNalUnits,
  nalType,
  setupVoip,
  splitAccessUnits,
  splitNalUnits,
  spsCodec
};