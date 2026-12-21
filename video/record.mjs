// Records the demo video's footage: drives the live sites in headless Chrome and saves
// a screencast of each scene as JPEG frames with their timestamps.
//
//   node video/record.mjs              all scenes
//   node video/record.mjs s2 s3        only these
//
// Output: video/out/frames/<scene>/NNNNN.jpg and video/out/frames/<scene>/frames.json.
// Needs Node 22+ (global WebSocket) and Chrome.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, "out", "frames");
const CHROME = process.env.CHROME || path.join(process.env.LOCALAPPDATA || "", "Google", "Chrome", "Application", "chrome.exe");
const KARO = process.env.KARO_URL || "https://karo-desk.vercel.app/";
const TAUSI = process.env.TAUSI_URL || "https://tausi-ridge.vercel.app/";
const PORT = 9337;
const WIDTH = 1280;
const HEIGHT = 720;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** A minimal Chrome DevTools Protocol client over one page's WebSocket. */
class Page {
  constructor(socket) {
    this.socket = socket;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = [];
    socket.addEventListener("message", (event) => this.receive(JSON.parse(event.data)));
  }

  static async open() {
    const created = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" }).then((r) => r.json());
    const socket = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", reject, { once: true });
    });
    return new Page(socket);
  }

  receive(message) {
    if (message.id && this.pending.has(message.id)) {
      const { resolve, reject } = this.pending.get(message.id);
      this.pending.delete(message.id);
      if (message.error) {
        reject(new Error(`${message.error.message}`));
      } else {
        resolve(message.result);
      }
    } else if (message.method) {
      for (const listener of this.listeners) {
        listener(message);
      }
    }
  }

  send(method, params = {}) {
    const id = this.nextId++;
    this.socket.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }

  async eval(expression) {
    const result = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) {
      throw new Error(`Page error: ${result.exceptionDetails.exception?.description || result.exceptionDetails.text}`);
    }
    return result.result.value;
  }

  async goto(url) {
    await this.send("Page.navigate", { url });
    await this.waitFor("document.readyState === 'complete'", 30000);
  }

  async waitFor(condition, timeout = 30000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (await this.eval(`!!(${condition})`).catch(() => false)) {
        return;
      }
      await sleep(150);
    }
    throw new Error(`Timed out waiting for: ${condition}`);
  }

  /** Type text into the focused element, one character at a time, like a person. */
  async type(selector, text, perChar = 38) {
    await this.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.scrollIntoView({block: "nearest"}); e.focus(); })()`);
    for (const char of text) {
      await this.send("Input.insertText", { text: char });
      await sleep(perChar);
    }
  }

  async enter() {
    const key = { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 };
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", ...key, text: "\r" });
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", ...key });
  }

  /** Click the first element matching selector whose text includes text. */
  async click(selector, text = "") {
    const ok = await this.eval(`(() => {
      const e = [...document.querySelectorAll(${JSON.stringify(selector)})].find((n) => n.textContent.includes(${JSON.stringify(text)}));
      if (!e) return false;
      e.scrollIntoView({block: "nearest"});
      e.click();
      return true;
    })()`);
    if (!ok) {
      throw new Error(`Nothing to click: ${selector} "${text}"`);
    }
  }

  /** Scroll the window so an element sits near the top, smoothly. */
  async scrollTo(selector, offset = 80) {
    await this.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); window.scrollTo({top: e.getBoundingClientRect().top + scrollY - ${offset}, behavior: "smooth"}); })()`);
    await sleep(900);
  }

  /** Scroll the chat panel to its newest message. */
  async chatToEnd() {
    await this.eval(`(() => { const m = document.querySelector("#ns-msgs"); if (m) m.scrollTo({top: m.scrollHeight, behavior: "smooth"}); })()`);
  }

  async startRecording(scene) {
    const dir = path.join(OUT, scene);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    this.frames = [];
    this.frameDir = dir;
    this.recordStart = Date.now() / 1000;
    this.onFrame = async (message) => {
      if (message.method !== "Page.screencastFrame") {
        return;
      }
      const { data, metadata, sessionId } = message.params;
      const file = `${String(this.frames.length).padStart(5, "0")}.jpg`;
      writeFileSync(path.join(dir, file), Buffer.from(data, "base64"));
      this.frames.push({ file, t: metadata.timestamp });
      this.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    };
    this.listeners.push(this.onFrame);
    await this.send("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: WIDTH, maxHeight: HEIGHT, everyNthFrame: 1 });
    // Nudge a repaint so the first frame arrives at once.
    await this.eval("document.body.style.outline = '0px solid transparent'; 1");
  }

  async stopRecording() {
    const end = Date.now() / 1000;
    await this.send("Page.stopScreencast");
    this.listeners = this.listeners.filter((listener) => listener !== this.onFrame);
    writeFileSync(path.join(this.frameDir, "frames.json"), JSON.stringify({ start: this.recordStart, end, frames: this.frames }, null, 1));
    return { frames: this.frames.length, seconds: end - this.recordStart };
  }
}

/** Ask Karo Desk's chat something and wait for the reply to finish. */
async function ask(page, text, until) {
  const before = await page.eval(`document.querySelectorAll("#ns-msgs .ns-msg").length`);
  await page.type("#ns-input", text);
  await sleep(250);
  await page.enter();
  await page.waitFor(`document.querySelectorAll("#ns-msgs .ns-msg").length > ${before}`, 15000);
  if (until) {
    await page.waitFor(until, 40000);
  }
  await sleep(700);
  await page.chatToEnd();
}

const SCENES = {
  // The problem and the product: the hero, then the desk.
  async s1(page) {
    await page.goto(KARO);
    await page.waitFor(`document.querySelector("#ns-input")`, 20000);
    await page.eval(`sessionStorage.clear(); 1`);
    await page.goto(KARO);
    await page.waitFor(`document.querySelector("#ns-input")`, 20000);
    await sleep(1200);
    await page.startRecording("s1");
    await sleep(7000);
    await page.eval(`window.scrollTo({top: 470, behavior: "smooth"})`);
    await sleep(6500);
  },
  // Achieng's letter: the fee check, line by line.
  async s2(page) {
    await page.startRecording("s2");
    await sleep(500);
    await ask(page, "Load the Achieng sample and tell me what the school may not charge.", `document.querySelector("#verdict")?.innerText.includes("11,700")`);
    await sleep(1800);
    await page.scrollTo("#verdict", 80);
    await sleep(3000);
    await page.scrollTo("#findings", 80);
    await sleep(4000);
  },
  // The fictional school's own site: the letter and its two codes.
  async s3(page) {
    await page.goto(TAUSI);
    await page.waitFor(`document.querySelector("#show-letter")`, 20000);
    await sleep(800);
    await page.startRecording("s3");
    await sleep(2500);
    await page.click("#show-letter");
    await sleep(600);
    await page.scrollTo("#letter", 80);
    await sleep(5000);
  },
  // Back on Karo Desk: consent, private context, the school's answer.
  async s4(page) {
    await page.goto(KARO);
    await page.waitFor(`document.querySelector("#ns-input")`, 20000);
    // The codes are never saved between page loads, so load the sample again to fill them.
    await page.click("button[data-sample]", "Achieng");
    await page.waitFor(`document.querySelector("#check-code")?.value === "TR-K7Q4"`, 10000);
    await page.scrollTo("#school-check", 70);
    await sleep(800);
    await page.startRecording("s4");
    await sleep(500);
    await ask(page, "Check this letter with the school.", `document.querySelector("#ns-msgs .ns-consent button")`);
    await sleep(2000);
    await page.click("#ns-msgs .ns-consent button", "Allow");
    await page.waitFor(`document.querySelector("#school-result")?.innerText.includes("not the school's")`, 40000);
    await page.waitFor(`[...document.querySelectorAll("#ns-msgs .ns-msg")].pop()?.innerText.startsWith("Do not pay into the account")`, 30000);
    await sleep(600);
    await page.eval(`(() => { const m = [...document.querySelectorAll("#ns-msgs .ns-msg")].pop(); m.scrollIntoView({block: "start", behavior: "smooth"}); })()`);
    await page.scrollTo("#school-check", 70);
    await sleep(5000);
  },
  // Cash by reporting day, then bursaries and a letter with blanks.
  async s5(page) {
    await page.startRecording("s5");
    await sleep(300);
    await ask(page, "How much cash do I need by reporting day? We already have the mattress and the blankets.", `document.querySelector("#ns-msgs")?.innerText.includes("Cash needed by reporting day")`);
    await page.scrollTo("#budget", 70);
    await sleep(2200);
    await ask(page, "Her father died last year. What help is there with fees?", `document.querySelector("#bursaries")?.innerText.includes("NG-CDF")`);
    await page.scrollTo("#help", 70);
    await sleep(3000);
  },
  // The irreversible step: the page's own dialog asks first.
  async s6(page) {
    await page.startRecording("s6");
    await sleep(300);
    await ask(page, "Make the fee report final.", `document.querySelector("dialog[open]")`);
    await sleep(3800);
    await page.eval(`[...document.querySelectorAll("dialog[open] button")].find((b) => b.textContent.includes("Make it final")).click(); 1`);
    await page.waitFor(`document.querySelector("#ns-msgs")?.innerText.includes("KD-2027")`, 30000);
    await sleep(1000);
    await page.chatToEnd();
    await sleep(2500);
  },
  // The end card.
  async s7(page) {
    await page.goto(pathToFileURL(path.join(HERE, "endcard.html")).href);
    await sleep(600);
    await page.startRecording("s7");
    await sleep(3000);
  },
};

async function main() {
  const wanted = process.argv.slice(2);
  const names = wanted.length ? wanted : Object.keys(SCENES);
  const profile = mkdtempSync(path.join(os.tmpdir(), "karo-rec-"));
  const chrome = spawn(CHROME, [
    "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
    `--window-size=${WIDTH},${HEIGHT}`, "--hide-scrollbars", "--force-device-scale-factor=1",
    "--no-first-run", "--no-default-browser-check", "--mute-audio", "about:blank",
  ], { stdio: "ignore" });
  try {
    for (let i = 0; i < 50; i++) {
      try {
        await fetch(`http://127.0.0.1:${PORT}/json/version`);
        break;
      } catch {
        await sleep(200);
      }
    }
    const page = await Page.open();
    await page.send("Page.enable");
    await page.send("Runtime.enable");
    await page.send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
    for (const name of names) {
      await SCENES[name](page);
      const result = await page.stopRecording();
      console.log(`${name}: ${result.frames} frames, ${result.seconds.toFixed(1)} s`);
    }
    page.socket.close();
  } finally {
    chrome.kill();
    await sleep(500);
    rmSync(profile, { recursive: true, force: true });
  }
}

await main();
