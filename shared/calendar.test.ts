import { expect, test } from "vitest";
import { ics, priorities } from "./calendar";

test("calendar export escapes text, encodes the reminder, and folds UTF-8 lines", () => {
  const content = ics(
    {
      key: "assessment-1",
      title: "Assessment, due\nsoon " + "界".repeat(30),
      due: "2026-12-20T07:50:00.000Z",
    },
    24,
  );
  expect(content).toContain("UID:assessment-1@opportunityos.local");
  expect(content).toContain("DTSTART:20261220T075000Z");
  expect(content).toContain("TRIGGER:-PT1440M");
  expect(content).toContain("SUMMARY:Assessment\\, due\\nsoon");
  for (const line of content.split("\r\n"))
    expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
});

test("daily priorities use the selected timezone and keep completed or invalid tasks out", () => {
  const tasks = [
    { key: "overdue", due: "2026-12-20T11:00:00.000Z", priority: "Low" },
    { key: "today-high", due: "2026-12-20T18:00:00.000Z", priority: "High" },
    { key: "tomorrow", due: "2026-12-20T19:00:00.000Z", priority: "High" },
    { key: "done", due: "2026-12-20T11:30:00.000Z", done: true },
    { key: "invalid", due: "not-a-date" },
  ];
  const result = priorities(
    tasks,
    "Asia/Kolkata",
    8,
    Date.parse("2026-12-20T12:00:00.000Z"),
  );
  expect(result.today.map((task) => task.key)).toEqual([
    "overdue",
    "today-high",
  ]);
  expect(result.alerts.map((task) => task.key)).toEqual([
    "overdue",
    "today-high",
    "tomorrow",
  ]);
});
