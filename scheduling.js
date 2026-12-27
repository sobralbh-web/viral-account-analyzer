export function isValidSchedule(schedule) {
  if (!schedule || typeof schedule !== "object") return false;
  if (!["title", "account", "platform", "scheduledAt"].every(key => typeof schedule[key] === "string" && schedule[key].trim())) return false;
  if (!Number.isFinite(new Date(schedule.scheduledAt).getTime())) return false;
  if (!["TikTok", "Instagram", "YouTube"].includes(schedule.platform)) return false;
  return typeof schedule.caption === "string";
}
