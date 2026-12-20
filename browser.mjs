import { mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import assert from "node:assert/strict";
mkdirSync(".data", { recursive: true });
const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
const screenshots = mkdtempSync(join(".data", `screenshots-${timestamp}-`));
console.log("QA screenshots", screenshots);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 120));
  });
  p.setDefaultTimeout(4500);
  const base = "http://127.0.0.1:4104/";
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const fill = (name, v) =>
    p
      .locator('[name="' + name + '"]')
      .first()
      .fill(v);
  for (const width of [1440, 1280, 768, 390]) {
    await p.setViewportSize({ width, height: 940 });
    await p.goto(base);
    await p.waitForSelector("h1");
    await p.waitForTimeout(450);
    await p.screenshot({ path: join(screenshots, `home${width}.png`) });
    if (width < 1000) await click("Toggle navigation");
    for (const name of [
      "Discover",
      "Opportunities",
      "Companies",
      "Contacts",
      "Applications",
      "Inbox",
      "Calendar",
      "Analytics",
      "Profile",
      "Settings",
      "Overview",
    ]) {
      await p
        .getByRole("link", { name, exact: true })
        .or(p.locator("aside a").filter({ hasText: name }))
        .first()
        .click();
      await p.waitForTimeout(120);
      assert(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
        name + " overflow " + width,
      );
      if (width < 1000 && name !== "Overview") await click("Toggle navigation");
    }
    console.log("Passed navigation", width);
  }
  await click("Toggle theme");
  await p.reload();
  await p.waitForSelector("html.dark");
  await click("Toggle theme");
  await p.setViewportSize({ width: 1280, height: 900 });
  await p.keyboard.press("Control+k");
  assert(
    await p.locator("#search").evaluate((el) => el === document.activeElement),
  );
  await click("Import hiring post");
  const company = "QA Grove " + Date.now();
  await fill(
    "body",
    "Company: " +
      company +
      "\nWe are hiring QA Engineer Intern!\nSkills: SQL\nApply at team@example.com",
  );
  await click("Review extraction");
  await p.getByRole("checkbox").first().check();
  await click("Confirm import");
  await p.locator("#search").fill(company);
  await p.locator("#search").press("Enter");
  await p.getByText("QA Engineer Intern", { exact: true }).first().click();
  await click("Track application");
  await p.locator("[name=stage]").selectOption("Applied");
  await p.locator("dialog form button.primary").click();
  await p.waitForSelector("dialog", { state: "hidden" });
  await p.reload();
  await p.getByText("QA Engineer Intern", { exact: true }).first().click();
  await click("Applied");
  await click("New draft");
  await click("Generate local draft");
  await p.waitForSelector("dialog textarea");
  await p.locator("dialog form button.primary").click();
  await p.waitForSelector("dialog", { state: "hidden" });
  await p.locator("aside a").filter({ hasText: "Inbox" }).click();
  await fill("subject", company + " assessment");
  await fill("received", "2026-12-17T13:20");
  await fill("body", "Complete the assessment within 72 hours.");
  await click("Analyze email");
  await p.waitForSelector("[name=due]");
  assert.equal(await p.locator("[name=due]").inputValue(), "2026-12-20T13:20");
  assert(await p.locator("[name=job]").inputValue());
  await click("Confirm and create task");
  await p.waitForURL("**/Calendar");
  await p.getByRole("heading", { name: "Today's priorities" }).waitFor();
  const [calendarDownload] = await Promise.all([
    p.waitForEvent("download"),
    p.getByRole("link", { name: /Export .* as calendar event/ })
      .first()
      .click(),
  ]);
  assert(calendarDownload.suggestedFilename().endsWith(".ics"));
  await p.reload();
  await p
    .getByText(company + " assessment", { exact: true })
    .first()
    .waitFor();
  await p.locator("aside a").filter({ hasText: "Applications" }).click();
  await p.locator(".board button").filter({ hasText: company }).click();
  await p.locator("[name=stage]").selectOption("Assessment");
  await p.locator("dialog form button.primary").click();
  await p.waitForSelector("dialog", { state: "hidden" });
  await p.reload();
  await p
    .locator(".board>div")
    .filter({ hasText: "Assessment" })
    .locator("button")
    .filter({ hasText: company })
    .waitFor();
  await p.locator("aside a").filter({ hasText: "Profile" }).click();
  await fill("name", "Demo Candidate");
  await click("Save");
  await p.getByRole("status").waitFor();
  await p.reload();
  await p.waitForSelector("[name=name]");
  assert.equal(await p.locator("[name=name]").inputValue(), "Demo Candidate");
  await p.route("**/api/dashboard", (route) =>
    route.fulfill({ status: 503, json: { error: "Test outage" } }),
  );
  await p.reload();
  await p.getByText(/Loading workspace/).waitFor();
  await p.getByText(/Unable to load/).waitFor();
  await p.unroute("**/api/dashboard");
  await click("Retry");
  await p.waitForSelector("[name=name]");
  await p.locator("aside a").filter({ hasText: "Discover" }).click();
  await fill("role", "QA developer");
  await p.getByRole("button", { name: "Save search", exact: true }).press("Enter");
  await p.getByText(/Manual · .*QA developer/).waitFor();
  assert(await p.getByRole("button", { name: "Run search" }).first().isDisabled());
  await p.setViewportSize({ width: 390, height: 900 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await p.setViewportSize({ width: 1280, height: 900 });
  await p.locator("aside a").filter({ hasText: "Settings" }).click();
  await p.getByText("Daily request budgets").waitFor();
  const scan = async (source, state) => {
    const runs = p.getByText(new RegExp(source + " · " + state + " · Attempt"));
    const previous = await runs.count();
    const row = p.locator(".discovery").filter({ hasText: source + " · Simulation" });
    await row.getByRole("button", { name: "Scan", exact: true }).press("Enter");
    await runs.nth(previous).waitFor({ timeout: 20000 });
  };
  await scan("failure", "Failed");
  await scan("fixture", "Succeeded");
  await scan("fixture", "Succeeded");
  const response = await p.request.get(base + "api/dashboard");
  assert(response.ok());
  const dashboard = await response.json();
  assert.equal(dashboard.jobs.filter(j => j.facts.source === "HTML fixture").length, 1);
  assert.equal(dashboard.runs.find(r => r.source === "fixture").result.added, 0);
  assert.equal(dashboard.suggestions.length, 0);
  console.log("Passed discovery fallback, failure and replay");
  assert.deepEqual(errors, []);
  console.log("Journey passed");
} catch (e) {
  console.log(
    (await browser.contexts()[0].pages()[0].locator("body").innerText()).slice(
      -500,
    ),
  );
  throw e;
} finally {
  await browser.close();
}
