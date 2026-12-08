import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import puppeteer from "puppeteer-core";

const port = Number(process.env.TEST_PORT || 4322);
const base = `http://127.0.0.1:${port}`;
const out = new URL("../docs/screenshots/", import.meta.url);
const checkoutEn = "https://example.com/cart/en";

function startServer() {
  return spawn("pnpm", ["exec", "next", "start", "-p", String(port)], {
    detached: true,
    env: {
      ...process.env,
      FOLLOW_CHECK_MODE: "mock",
      MOCK_FOLLOWERS: "maria_ai",
      X_BEARER_TOKEN: "",
      CHECKOUT_URL_EN: checkoutEn,
      CHECKOUT_URL_ES: "https://example.com/cart/es",
      CHECKOUT_URL_PT: "https://example.com/cart/pt",
      RATE_LIMIT_PER_MINUTE: "40",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function stop(child) {
  if (!child.pid) return;
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    child.kill("SIGTERM");
  }
}

async function waitReady(child) {
  const deadline = Date.now() + 90_000;
  let log = "";
  child.stdout?.on("data", (chunk) => {
    log += chunk.toString();
  });
  child.stderr?.on("data", (chunk) => {
    log += chunk.toString();
  });
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`dev server exited\n${log}`);
    try {
      if ((await fetch(`${base}/api/health`)).ok) return;
    } catch {
      // still booting
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  throw new Error(`dev server did not start\n${log.slice(-2000)}`);
}

const child = startServer();
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

try {
  await waitReady(child);
  await mkdir(out, { recursive: true });
  const page = await browser.newPage();

  const html = await fetch(base).then((response) => response.text());
  if (html.includes("example.com/cart")) {
    throw new Error("Initial HTML contains a checkout link");
  }

  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await page.goto(base, { waitUntil: "networkidle0" });
  await page.waitForSelector("html[data-ready=true]");
  await page.screenshot({ path: new URL("01-landing.png", out).pathname, fullPage: true });

  await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
  await page.screenshot({
    path: new URL("05-landing-desktop.png", out).pathname,
    fullPage: true,
  });
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });

  await page.click(".lang button:nth-child(2)");
  await page.waitForFunction(() =>
    (document.querySelector("h1")?.textContent || "").includes("Consigue"),
  );
  await page.click(".lang button:nth-child(1)");
  await page.waitForFunction(() =>
    (document.querySelector("h1")?.textContent || "").includes("Get the"),
  );

  await page.type("input[name=username]", "ada_lovelace");
  await page.click("form button.button");
  await page.waitForSelector('[data-phase="verifying"]');
  await page.screenshot({ path: new URL("02-verifying.png", out).pathname, fullPage: true });
  await page.waitForSelector('[data-phase="not_following"]');
  const deniedHtml = await page.content();
  if (deniedHtml.includes("example.com/cart")) {
    throw new Error("Not-following DOM contains a checkout link");
  }
  await page.screenshot({
    path: new URL("03-not-following.png", out).pathname,
    fullPage: true,
  });

  await page.click(".text-button");
  await page.waitForSelector('[data-phase="form"]');
  await page.click("input[name=username]");
  await page.keyboard.down("Control");
  await page.keyboard.press("a");
  await page.keyboard.up("Control");
  await page.keyboard.press("Backspace");
  await page.type("input[name=username]", "https://x.com/maria_ai");
  await page.click("form button.button");
  await page.waitForSelector('[data-phase="unlocked"]');
  const href = await page.$eval("a.button-mint", (node) => node.getAttribute("href") || "");
  if (href !== checkoutEn) throw new Error("Claim link was not the configured checkout URL");
  await page.screenshot({ path: new URL("04-unlocked.png", out).pathname, fullPage: true });
  console.log("Walkthrough passed");
} finally {
  await browser.close();
  stop(child);
}
