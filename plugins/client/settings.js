const generalOptions = {
  ALLWAYS_ONLINE: "Always online",
  AUTO_DL: "Auto downloader",
  AUTO_REACTION: "Auto reaction",
  AUTO_UPDATE: "Auto update",
  CHANNEL_REACTION: "Channel reaction",
  CMD_REACTION: "Command reaction",
  DISABLE_GRP: "Disable bot in groups",
  DISABLE_PM: "Disable bot in private chats",
  ERROR_MSG: "Error messages",
  KICK_BLOCK: "Block kicked users",
  LOG_MSG: "Log messages",
  NSFW: "NSFW commands",
  PM_BLOCKER: "Block private messages",
  READ_MSG: "Read messages",
  STARTING_MSG: "Starting message",
  VIEWONES: "View once",
  REJECT_GROUP_CALL: "Reject group calls"
};


const statusOptions = {
  STATUS_REACTION: "Status reaction",
  STATUS_REPLY: "Status reply",
};

const isOn = (val) => val === true || ["true", "on"].includes(String(val).toLowerCase());
const isOff = (val) => !val || ["false", "off"].includes(String(val).toLowerCase());

function settingsToggle(key, name, enabled) {
  return {
    displayText: `${name} ${enabled ? "off" : "on"}`,
    id: `setvar ${key}:${enabled ? "false" : "true"}`,
  };
};

function getSettingsValues(Config) {
  const values = [];


  const isPublic = String(Config.WORK_TYPE).toLowerCase() === "public";
  values.push({
    displayText: `Mode ${isPublic ? "private" : "public"}`,
    id: `mode ${isPublic ? "private" : "public"}`,
  });

  for (const [key, name] of Object.entries(generalOptions)) {
    values.push(settingsToggle(key, name, isOn(Config[key])));
  }

  const rejectOn = isOn(Config.REJECT_CALL);
  values.push(settingsToggle("REJECT_CALL", "Reject calls", rejectOn));
  if (rejectOn) {
    values.push(settingsToggle("CALL_BLOCK", "Block callers", isOn(Config.CALL_BLOCK)));
  }


  const statusViewOn = !isOff(Config.STATUS_VIEW);
  values.push(settingsToggle("STATUS_VIEW", "Status view", statusViewOn));


  values.push(settingsToggle("SAVE_STATUS", "Save status", isOn(Config.SAVE_STATUS)));

  if (statusViewOn) {
    for (const [key, name] of Object.entries(statusOptions)) {
      values.push(settingsToggle(key, name, isOn(Config[key])));
    }
  }

  return values;
};

module.exports = {
  settingsToggle,
  getSettingsValues
};
