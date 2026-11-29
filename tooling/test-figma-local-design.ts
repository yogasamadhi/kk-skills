import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { runInNewContext } from "node:vm";

type Report = {
  runId: string;
  status: string;
  error?: string;
  changed?: Array<{ id: string; characters: string }>;
};
type Message = { type: string; endpoint: string; report: Report };

const temporary = await mkdtemp(path.join(os.tmpdir(), "figma-local-design-"));
const skill = path.join(temporary, "standalone-skill");
const fileKey = "ExampleFigmaFileKey123";
const target = path.join(temporary, "target.json");
const job = path.join(temporary, "job.js");

async function start() {
  const probe = createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const port = (probe.address() as AddressInfo).port;
  await new Promise<void>((resolve) => probe.close(() => resolve()));
  const child = spawn(process.execPath, ["--experimental-strip-types", path.join(skill, "scripts/run-local.ts"), target, "edit", job], {
    env: { ...process.env, KK_FIGMA_LOCAL_HOME: temporary, KK_FIGMA_LOCAL_PORT: String(port), KK_FIGMA_LOCAL_TIMEOUT_MS: "5000" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const stopped = once(child, "exit");
  const stdout = createInterface({ input: child.stdout });
  const ready = await stdout[Symbol.asyncIterator]().next();
  assert.equal(ready.done, false);
  const result = JSON.parse(ready.value);
  assert.equal(result.status, "ready");
  const code = await readFile(path.join(path.dirname(result.manifest), "code.js"), "utf8");
  return { code, manifest: result.manifest as string, report: result.report as string, stopped };
}

async function run(code: string, anchorName: string) {
  const page = { id: "0:1", type: "PAGE", name: "Canvas", children: [] as unknown[] };
  const anchor = { id: "1:20", type: "FRAME", name: anchorName, parent: page };
  const title = { id: "1:21", type: "TEXT", name: "Original title", characters: "Before", parent: anchor };
  const unrelated = { id: "1:22", type: "TEXT", name: "Unrelated title", characters: "Keep", parent: page };
  page.children.push(anchor, unrelated);
  const nodes = new Map<string, typeof page | typeof anchor | typeof title | typeof unrelated>([
    [page.id, page], [anchor.id, anchor], [title.id, title], [unrelated.id, unrelated],
  ]);
  const ui = {
    onmessage: (_event: { type: string }) => {},
    async postMessage(message: Message) {
      const claim = message.type === "claim";
      try {
        const response = await fetch(message.endpoint + (claim ? "/claim" : "/report"), {
          method: "POST",
          body: JSON.stringify(claim ? { runId: message.report.runId } : message.report),
          headers: { "Content-Type": "application/json" },
        });
        ui.onmessage({ type: response.ok ? (claim ? "claimed" : "reported") : (claim ? "claim-error" : "report-error") });
      } catch {
        ui.onmessage({ type: claim ? "claim-error" : "report-error" });
      }
    },
  };
  const message = await new Promise<string>((resolve) => {
    const figma = {
      editorType: "figma",
      fileKey,
      root: { name: "Synthetic existing design" },
      currentPage: page,
      getNodeByIdAsync: async (id: string) => nodes.get(id),
      showUI: () => queueMicrotask(() => ui.onmessage({ type: "ready" })),
      closePlugin: resolve,
      ui,
    };
    runInNewContext(code, { figma, __html__: "", setTimeout, clearTimeout, console });
  });
  return { message, title, unrelated, children: page.children };
}

try {
  await cp(path.resolve("skills/figma-local-design"), skill, { recursive: true });
  await writeFile(target, JSON.stringify({
    url: "https://www.figma.com/design/" + fileKey,
    page: { id: "0:1", name: "Canvas" },
    anchors: [{ id: "1:20", name: "Existing screen", type: "FRAME" }],
  }));
  await writeFile(job, `async ({ byId }) => {
    const node = await byId("1:21", { type: "TEXT", name: "Original title" });
    node.characters = "After";
    return { changedIds: [node.id] };
  }`);

  const guarded = await start();
  const wrong = await run(guarded.code, "Different screen");
  assert.equal((await guarded.stopped)[0], 1);
  const failure = JSON.parse(await readFile(guarded.report, "utf8")) as Report;
  assert.match(failure.error ?? "", /节点名称不符/);
  assert.equal(wrong.title.characters, "Before");

  const requested = await start();
  assert.equal(requested.manifest, guarded.manifest);
  const changed = await run(requested.code, "Existing screen");
  assert.equal((await requested.stopped)[0], 0);
  const receipt = JSON.parse(await readFile(requested.report, "utf8")) as Report;
  assert.equal(receipt.status, "ok");
  assert.equal(receipt.changed?.[0]?.id, changed.title.id);
  assert.equal(changed.title.characters, "After");
  assert.equal(changed.unrelated.characters, "Keep");
  assert.equal(changed.children.length, 2);

  const replay = await run(requested.code, "Existing screen");
  assert.match(replay.message, /未获得有效的本机执行许可/);
  assert.equal(replay.title.characters, "Before");
  console.log("Figma local design: guarded target, in-place edit, stable manifest and replay protection passed");
} finally {
  await rm(temporary, { recursive: true, force: true });
}
