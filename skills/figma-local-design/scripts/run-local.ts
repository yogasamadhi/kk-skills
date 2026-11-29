import { createHash, randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { homedir } from "node:os";
import path from "node:path";

type Mode = "inspect" | "edit";
type Anchor = { id: string; name?: string; type?: string };
type Profile = {
  url: string;
  fileKey: string;
  label?: string;
  page: { id: string; name?: string };
  anchors: Anchor[];
  blank: boolean;
  inspectIds: string[];
  previewIds: string[];
};

const NODE_ID = /^\d+:\d+$/;
const MAX_BODY_BYTES = 16 * 1024 * 1024;
const PNG_MAGIC = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("配置须为 JSON 对象");
  return value as Record<string, unknown>;
}

function nodeId(value: unknown): string {
  if (typeof value !== "string" || !NODE_ID.test(value)) throw new Error("节点 ID 须为 Figma API 格式，例如 12:34");
  return value;
}

function optionalText(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !value.trim()) throw new Error("名称和类型须为非空文本");
  return value;
}

function entries(value: unknown): unknown[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error("配置中的列表须为 JSON 数组");
  return value;
}

function loadProfile(value: unknown, mode: Mode): Profile {
  const raw = record(value);
  const url = new URL(String(raw.url));
  const design = url.pathname.match(/^\/design\/([A-Za-z0-9]{12,})(?:\/branch\/([A-Za-z0-9]{12,}))?(?:\/|$)/);
  const fileKey = design?.[2] ?? design?.[1];
  if (url.protocol !== "https:" || !["www.figma.com", "figma.com"].includes(url.host) || !fileKey ||
      url.username || url.password || (url.pathname.includes("/branch/") && !design?.[2])) {
    throw new Error("目标须为 Figma Design 文件或分支链接");
  }
  const page = record(raw.page);
  const anchors = entries(raw.anchors).map((item) => {
    const anchor = record(item);
    const name = optionalText(anchor.name);
    const type = optionalText(anchor.type);
    if (!name && !type) throw new Error("定位节点须同时指定名称或类型");
    return { id: nodeId(anchor.id), name, type };
  });
  const blank = raw.blank === true;
  if (mode === "edit" && !anchors.length && !blank) throw new Error("现有设计稿至少需要一个定位节点");
  if (blank && anchors.length) throw new Error("空白草稿与现有设计定位不能同时指定");
  return {
    url: `https://www.figma.com/design/${design?.[1]}${design?.[2] ? "/branch/" + fileKey : ""}`,
    fileKey,
    label: optionalText(raw.label),
    page: { id: nodeId(page.id), name: optionalText(page.name) },
    anchors,
    blank,
    inspectIds: entries(raw.inspectIds).map(nodeId),
    previewIds: entries(raw.previewIds).map(nodeId),
  };
}

async function writeAtomic(filename: string, data: string | Uint8Array): Promise<void> {
  const pending = filename + "." + randomUUID();
  await writeFile(pending, data, { mode: 0o600 });
  await rename(pending, filename);
}

async function body(request: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of request) {
    const data = Buffer.from(chunk);
    length += data.length;
    if (length > MAX_BODY_BYTES) throw new Error("本地回执超过大小限制");
    chunks.push(data);
  }
  return Buffer.concat(chunks);
}

function send(response: ServerResponse, status: number): void {
  response.writeHead(status, {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Private-Network": "true",
  }).end();
}

function renderReport(value: unknown, runId: string, mode: Mode): Record<string, unknown> {
  const report = record(value);
  if (report.runId !== runId || report.mode !== mode || !["ok", "error"].includes(String(report.status))) {
    throw new Error("回执与当前任务不符");
  }
  return report;
}

async function main(): Promise<void> {
  const [profilePath, mode, jobPath] = process.argv.slice(2);
  if (!profilePath || (mode !== "inspect" && mode !== "edit") || ((mode === "edit") !== Boolean(jobPath)) ||
      process.argv.length > 5) {
    throw new Error("用法: node --experimental-strip-types scripts/run-local.ts <target.json> <inspect|edit> [job.js]");
  }

  const profile = loadProfile(JSON.parse(await readFile(profilePath, "utf8")), mode);
  const localRoot = path.resolve(process.env.KK_FIGMA_LOCAL_HOME ?? path.join(homedir(), ".local", "share", "kk-skills", "figma"));
  const port = Number(process.env.KK_FIGMA_LOCAL_PORT ?? "39764");
  const timeout = Number(process.env.KK_FIGMA_LOCAL_TIMEOUT_MS ?? "300000");
  if (!Number.isInteger(port) || port < 1024 || port > 65535 || !Number.isSafeInteger(timeout) || timeout < 1000) {
    throw new Error("本机端口或等待时长无效");
  }

  const runId = randomUUID();
  const token = randomUUID();
  const baseUrl = `http://localhost:${port}`;
  const pluginId = (10n ** 18n + BigInt("0x" + createHash("sha256").update("kk-figma-local:" + profile.fileKey).digest("hex")) % (9n * 10n ** 18n)).toString();
  const bundle = path.join(localRoot, "plugins", profile.fileKey);
  const resultDirectory = path.join(localRoot, "runs", runId);
  const reportPath = path.join(resultDirectory, "report.json");
  const manifestPath = path.join(bundle, "manifest.json");
  const assetDir = new URL("../assets/", import.meta.url);

  const [runner, ui, editCode] = await Promise.all([
    readFile(new URL("runner.js", assetDir), "utf8"),
    readFile(new URL("report.html", assetDir), "utf8"),
    jobPath ? readFile(jobPath, "utf8") : Promise.resolve("null"),
  ]);
  const settings = { ...profile, runId, mode, endpoint: baseUrl + "/" + token };
  const script = `const settings = ${JSON.stringify(settings)};\nconst edit = (\n${editCode}\n);\n${runner}`;
  const checked = spawnSync(process.execPath, ["--check", "-"], { input: script, encoding: "utf8" });
  if (checked.error || checked.status !== 0) throw new Error(checked.stderr || String(checked.error));

  let completed = false;
  let claimed = false;
  let timer: NodeJS.Timeout | undefined;
  const server = createServer(async (req, res) => {
    const route = req.url?.slice(token.length + 1);
    if (!req.url?.startsWith("/" + token + "/")) return send(res, 404);
    if (req.method === "OPTIONS") return send(res, 204);
    if (req.method !== "POST" || completed) return send(res, 405);
    try {
      const data = await body(req);
      if (route === "/claim") {
        const claim = record(JSON.parse(data.toString("utf8")));
        if (mode !== "edit" || completed || claimed || claim.runId !== runId) return send(res, 409);
        claimed = true;
        return send(res, 204);
      }
      if (route === "/report") {
        const report = renderReport(JSON.parse(data.toString("utf8")), runId, mode);
        if (mode === "edit" && report.status === "ok" && !claimed) return send(res, 409);
        await writeAtomic(reportPath, JSON.stringify(report, null, 2) + "\n");
        completed = true;
        process.exitCode = report.status === "ok" ? 0 : 1;
        console.log(JSON.stringify({ status: report.status, report: reportPath }));
        send(res, 204);
        clearTimeout(timer);
        server.close();
        return;
      }
      const previewId = decodeURIComponent(route?.match(/^\/preview\/([^/]+)$/)?.[1] ?? "");
      if (NODE_ID.test(previewId) && data.subarray(0, PNG_MAGIC.length).equals(PNG_MAGIC)) {
        await writeAtomic(path.join(resultDirectory, "preview-" + previewId.replace(":", "-") + ".png"), data);
        return send(res, 204);
      }
      return send(res, 400);
    } catch {
      return send(res, 400);
    }
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      server.off("error", reject);
      resolve();
    });
  });
  try {
    await mkdir(bundle, { recursive: true, mode: 0o700 });
    await mkdir(resultDirectory, { recursive: true, mode: 0o700 });
    await writeAtomic(path.join(bundle, "code.js"), script);
    await writeAtomic(path.join(bundle, "report.html"), ui);
    await writeAtomic(manifestPath, JSON.stringify({
      name: profile.label ? "KK Skills · " + profile.label + " · Figma 本地设计" : "KK Skills · Figma 本地设计",
      id: pluginId,
      api: "1.0.0",
      main: "code.js",
      ui: "report.html",
      editorType: ["figma"],
      documentAccess: "dynamic-page",
      networkAccess: { allowedDomains: ["none"], devAllowedDomains: [baseUrl] },
    }, null, 2) + "\n");
  } catch (error) {
    server.close();
    throw error;
  }
  console.log(JSON.stringify({ status: "ready", mode, targetUrl: profile.url, manifest: manifestPath, runId, report: reportPath }));
  timer = setTimeout(() => {
    console.error("等待本地 Figma 插件回执超时。编辑任务请先检查画布是否已经变更。");
    process.exitCode = 1;
    server.close();
  }, timeout);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
