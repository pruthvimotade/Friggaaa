import { DateTime } from "luxon";

function fold(line: string) {
  let bytes = 0, result = "";
  const encoder = new TextEncoder();
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    if (bytes + size > 75) {
      result += "\r\n ";
      bytes = 1;
    }
    result += ch;
    bytes += size;
  }
  return result;
}

export function ics(task: { key: string; title: string; due: string }, hours: number) {
  const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g,"").replace(/\.\d+Z$/, "Z");
  const title = task.title.replace(/\\/g, "\\\\").replace(/\r\n?|\n/g, "\\n").replace(/[,;]/g, "\\$&");
  const start = Date.parse(task.due);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//OpportunityOS//EN",
    "BEGIN:VEVENT", "UID:" + task.key + "@opportunityos.local", "DTSTAMP:" + stamp(Date.now()),
    "DTSTART:" + stamp(start), "DTEND:" + stamp(start + 900000), "SUMMARY:" + title,
    "BEGIN:VALARM", "TRIGGER:-PT" + Math.max(0, Math.round(hours * 60)) + "M",
    "ACTION:DISPLAY", "DESCRIPTION:Deadline", "END:VALARM", "END:VEVENT", "END:VCALENDAR", "",
  ].map(fold).join("\r\n");
}

export function priorities<T extends { due: string; done?: boolean; priority?: string }>(
  tasks: T[], zone: string, hours: number, now = Date.now(),
) {
  const today = DateTime.fromMillis(now, { zone }).endOf("day").toMillis();
  const rank = (p?: string) => p === "High" ? 0 : p === "Low" ? 2 : 1;
  const open = tasks.filter(t => !t.done && Number.isFinite(Date.parse(t.due)));
  const sort = (a: T, b: T) => Number(Date.parse(b.due) < now) - Number(Date.parse(a.due) < now) ||
    rank(a.priority) - rank(b.priority) || Date.parse(a.due) - Date.parse(b.due);
  return {
    today: open.filter(t => Date.parse(t.due) <= today).sort(sort),
    alerts: open.filter(t => Date.parse(t.due) <= now + hours * 3600000).sort(sort),
  };
}
