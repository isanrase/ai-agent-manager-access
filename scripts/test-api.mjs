import { spawn } from "node:child_process";

const port = Number(process.env.TEST_PORT || 4321);
const base = `http://127.0.0.1:${port}`;
const checkout = {
  en: "https://example.com/cart/en",
  es: "https://example.com/cart/es",
  pt: "https://example.com/cart/pt",
};

function startServer() {
  return spawn("pnpm", ["exec", "next", "dev", "-p", String(port)], {
    detached: true,
    env: {
      ...process.env,
      FOLLOW_CHECK_MODE: "mock",
      MOCK_FOLLOWERS: "maria_ai",
      X_BEARER_TOKEN: "",
      CHECKOUT_URL_EN: checkout.en,
      CHECKOUT_URL_ES: checkout.es,
      CHECKOUT_URL_PT: checkout.pt,
      RATE_LIMIT_PER_MINUTE: "30",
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
    if (child.exitCode !== null) {
      throw new Error(`dev server exited\n${log}`);
    }
    try {
      const response = await fetch(`${base}/api/health`);
      if (response.ok) return;
    } catch {
      // still booting
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  throw new Error(`dev server did not start\n${log.slice(-2000)}`);
}

async function post(username, force = false) {
  const response = await fetch(`${base}/api/check`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username, force }),
  });
  const body = await response.json();
  return { status: response.status, body };
}

const child = startServer();
try {
  await waitReady(child);

  const page = await fetch(base);
  const html = await page.text();
  if (html.includes("example.com/cart")) throw new Error("Landing HTML contains a checkout link");

  const health = await fetch(`${base}/api/health`).then((response) => response.json());
  if (health.mode !== "mock" || health.previewUser !== "maria_ai") {
    throw new Error(`Unexpected health payload: ${JSON.stringify(health)}`);
  }

  const unlocked = await post("https://x.com/maria_ai");
  if (unlocked.body.status !== "following") throw new Error(JSON.stringify(unlocked.body));
  if (JSON.stringify(unlocked.body.checkout) !== JSON.stringify(checkout)) {
    throw new Error("Unlocked response did not return the configured checkout links");
  }

  const denied = await post("@stranger", true);
  if (denied.body.status !== "not_following") throw new Error(JSON.stringify(denied.body));
  if (JSON.stringify(denied.body).includes("example.com")) {
    throw new Error("Not-following response contains a checkout link");
  }

  const missing = await post("notfound");
  if (missing.status !== 404 || missing.body.status !== "not_found") {
    throw new Error(JSON.stringify(missing));
  }

  const invalid = await post("not a user");
  if (invalid.status !== 400) throw new Error(JSON.stringify(invalid));

  console.log("API checks passed in mock mode");
} finally {
  stop(child);
}
