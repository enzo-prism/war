// Run against a local Vite server or a deployed build, using installed Chrome.
import { chromium } from "playwright-core";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
const [host = "http://localhost:5173/", dir = "benchmarks"] =
  process.argv.slice(2);
const shots = [
  ["portrait", "duel=nolan,mark", "jungle", 0.43],
  ["flight", "match=relay", "jungle", 1.75],
  ["collapse", "duel=nolan,mark", "jungle", 2.41],
  ["army", "duel=nolan,mark", "desert", 2.17],
];
const errors = [],
  results = [];
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  for (const [id, match, map, time] of shots) {
    const target = new URL(host);
    for (const [key, value] of new URLSearchParams(match))
      target.searchParams.set(key, value);
    for (const [key, value] of Object.entries({
      map,
      seed: "2223",
      profile: "1",
    }))
      target.searchParams.set(key, value);
    await page.goto(target.href);
    if (id === "army")
      for (const side of [0, 1]) {
        const input = page.locator("input[type=number]").nth(side);
        await input.fill("100");
        await input.blur();
      }
    await page.click("#start");
    await page.waitForSelector("#player", { timeout: 90000 });
    await page.locator("#player input[type=range]").evaluate((bar, t) => {
      bar.value = String(t);
      bar.dispatchEvent(new Event("input", { bubbles: true }));
    }, time);
    if (id === "portrait") await page.keyboard.press("v");
    await page.waitForTimeout(900);
    await page.screenshot({ path: join(dir, id + ".png") });
    await page.selectOption("#player select", "0.1");
    await page.click("[data-cmd=play]");
    const metrics = await page.evaluate(async () => {
      const field = document.querySelector("#field");
      const tick = () =>
        new Promise((resolve) => requestAnimationFrame(resolve));
      const times = [];
      for (let i = 0; i < 24; i++) await tick();
      let last = await tick();
      for (let i = 0; i < 120; i++) {
        const now = await tick();
        times.push(now - last);
        last = now;
      }
      times.sort((a, b) => a - b);
      const ms = (n) => +n.toFixed(2);
      return {
        fps: ms(120000 / times.reduce((a, b) => a + b)),
        medianMs: ms(times[59]),
        p95Ms: ms(times[113]),
        resolution: [field.width, field.height],
        ...field.dataset,
      };
    });
    results.push({ id, time, url: target.href, ...metrics });
    console.log(id, metrics);
    if (errors.length) throw new Error(errors.slice(0, 4).join("\n"));
  }
  await writeFile(
    join(dir, "results.json"),
    JSON.stringify(
      { chrome: browser.version(), speed: 0.1, results },
      null,
      2,
    ) + "\n",
  );
} finally {
  await browser.close();
}
