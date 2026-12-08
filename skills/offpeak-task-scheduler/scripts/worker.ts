import { spawn } from "node:child_process";
import { accessSync, closeSync, constants, mkdirSync, mkdtempSync, openSync, readFileSync, renameSync, rmSync, rmdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const minute = 60_000;
const day = 24 * 60 * minute;
const beijingOffset = 8 * 60 * minute;
type Hours = readonly [number, number];
type Rate = {
  peak: readonly Hours[];
  weekdaysOnly?: true;
  holidaysOff?: true;
  expiresByAnnouncement?: true;
  source: string;
  discount: string;
  previewOnly?: true;
};

const bailianDiscountedDeepSeek = "deepseek-v4-pro-0813, deepseek-v4-flash-0731, deepseek-v4.1-flash, deepseek-v4.1-flash-1017";
const rates = {
  "deepseek-api": {
    peak: [[9, 12], [14, 18]], weekdaysOnly: true, holidaysOff: true,
    discount: "0.5× model token price",
    source: "https://api-docs.deepseek.com/zh-cn/quick_start/pricing/",
  },
  "glm-coding-plan": {
    peak: [[14, 18]], weekdaysOnly: true, discount: "0.5× base model credits",
    source: "https://docs.bigmodel.cn/cn/coding-plan/overview",
  },
  "minimax-code-plan": {
    peak: [[9, 23]], expiresByAnnouncement: true, discount: "0.5× subscription tokens in MiniMax Code",
    source: "https://platform.minimax.cn/docs/m-plan/off-peak-offer.md",
  },
  "mimo-token-plan": {
    peak: [[8, 24]], discount: "0.8× subscription credits",
    source: "https://mimo.mi.com/docs/zh-CN/quick-start/faq/token-plan/Usage%26Quota",
  },
  "bailian-token-plan-personal": {
    peak: [[8, 22]], expiresByAnnouncement: true, previewOnly: true,
    discount: `0.4× credits for qwen3.8-max and qwen3.8-flash; 0.5× for ${bailianDiscountedDeepSeek}`,
    source: "https://docs.bailian.console.aliyun.com/zh/model-studio/token-plan-personal-overview",
  },
  "bailian-token-plan-team": {
    peak: [[8, 22]], expiresByAnnouncement: true, previewOnly: true,
    discount: `0.5× credits for ${bailianDiscountedDeepSeek}`,
    source: "https://docs.bailian.console.aliyun.com/zh/model-studio/token-plan-team-overview",
  },
  "qianfan-token-plan-personal": {
    peak: [[8, 22]], expiresByAnnouncement: true, previewOnly: true,
    discount: "Advertised 0.2× for DeepSeek-V4.1-Flash, DeepSeek-V4-Pro-0813 and GLM-5.3; confirm account eligibility",
    source: "https://cloud.baidu.com/product/ai_benefit.html",
  },
  "qianfan-token-plan-enterprise": {
    peak: [[8, 21]], expiresByAnnouncement: true, previewOnly: true,
    discount: "Advertised from 0.2× points on eligible models; confirm account eligibility and model multiplier",
    source: "https://cloud.baidu.com/product/qianfan_home/token_plan.html",
  },
  "bailian-model-api": {
    peak: [[8, 22]], previewOnly: true,
    discount: "Off-peak token prices for models with a peak/off-peak rate in the regional price table",
    source: "https://help.aliyun.com/zh/model-studio/model-pricing",
  },
  "qianfan-model-api": {
    peak: [[8, 22]], previewOnly: true,
    discount: "Off-peak online inference prices on qualifying model cards",
    source: "https://cloud.baidu.com/product/qianfan.html",
  },
  "tencent-tokenhub-api": {
    peak: [[9, 12], [14, 18]], weekdaysOnly: true, previewOnly: true,
    discount: "Off-peak token prices for eligible DeepSeek routes; verify the deployment and region",
    source: "https://cloud.tencent.com/announce/detail/2449",
  },
  "volcengine-ark-api": {
    peak: [[9, 12], [14, 18]], weekdaysOnly: true, previewOnly: true,
    discount: "Off-peak token prices for deepseek-v4.1-flash; classified by request completion",
    source: "https://docs.volcengine.com/docs/ark/model-pricing?lang=zh",
  },
} satisfies Record<string, Rate>;

type RateId = keyof typeof rates;

const providers = {
  "deepseek-api": {
    responsesUrl: "https://api.deepseek.com/",
    completionsUrl: "https://api.deepseek.com",
    messagesUrl: "https://api.deepseek.com/anthropic",
    piProvider: "deepseek",
    piKey: "DEEPSEEK_API_KEY",
    key: "DEEPSEEK_API_KEY",
    models: /^deepseek-[a-z0-9.-]+$/,
  },
  "glm-coding-plan": {
    responsesUrl: "https://open.bigmodel.cn/api/v1",
    completionsUrl: "https://open.bigmodel.cn/api/coding/paas/v4",
    messagesUrl: "https://open.bigmodel.cn/api/anthropic",
    piProvider: "zai-coding-cn",
    piKey: "ZAI_CODING_CN_API_KEY",
    key: "GLM_CODING_PLAN_API_KEY",
    models: /^glm-[a-z0-9.-]+$/,
  },
  "minimax-code-plan": {
    models: /^MiniMax-M[a-zA-Z0-9.-]+$/,
  },
  "mimo-token-plan": {
    messagesUrl: "https://token-plan-cn.xiaomimimo.com/anthropic",
    key: "MIMO_TOKEN_PLAN_API_KEY",
    models: /^mimo-v2\.6-(?:flash|pro|pro-ultraspeed)$/,
  },
};

type Provider = keyof typeof providers & RateId;
type ApiProvider = Exclude<Provider, "minimax-code-plan">;
const subscriptionKeyPattern = /^(?:tp|ttp)-[^\s]+$/;
const apiKeys = [...new Set(Object.values(providers).flatMap((entry) =>
  "piKey" in entry ? [entry.key, entry.piKey] : "key" in entry ? [entry.key] : []))];
const ratesCheckedOn = "2026-12-04";

const runnerProviders = {
  codex: ["deepseek-api", "glm-coding-plan"],
  pi: ["deepseek-api", "glm-coding-plan"],
  dsh: ["deepseek-api"],
  claude: ["deepseek-api", "glm-coding-plan", "mimo-token-plan"],
  "minimax-code": ["deepseek-api", "minimax-code-plan"],
  "grok-build": ["deepseek-api"],
} satisfies Record<string, Provider[]>;
type RunnerKind = keyof typeof runnerProviders;
type Runner = {
  kind: RunnerKind;
  provider: Provider;
  model: string;
  executable: string;
  modelCatalog?: string;
  sandboxLauncher?: string;
  minimaxDataDir?: string;
  offpeakVerifiedThrough?: string;
};
type Config = {
  defaultRunner: string;
  runners: Map<string, Runner>;
  deepseekHolidays: string[];
};
type Task = {
  id: string;
  cwd: string;
  prompt: string;
  deadline: number;
  maxMinutes: number;
  sandbox: "read-only" | "workspace-write";
  codingTask: boolean;
  runnerId: string;
  runner: Runner;
};
type Slot = { start: number; end: number };
type Outcome = { status: "finished" | "failed" | "timed-out" | "interrupted"; exitCode: number | null; signal: string | null };

function readJson(file: string): unknown {
  let data: string;
  try {
    data = readFileSync(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
  try {
    return JSON.parse(data);
  } catch {
    throw new Error(`Invalid JSON in ${file}`);
  }
}

function object(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${label} must be an object`);
  return value as Record<string, unknown>;
}

function absolute(value: unknown, label: string): string {
  if (typeof value !== "string" || !path.isAbsolute(value)) throw new Error(`${label} must be an absolute path`);
  return value;
}

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().startsWith(value);
}

function isRunnerKind(kind: unknown): kind is RunnerKind {
  return typeof kind === "string" && Object.hasOwn(runnerProviders, kind);
}

function isRateId(value: unknown): value is RateId {
  return typeof value === "string" && Object.hasOwn(rates, value);
}

function isProvider(value: unknown): value is Provider {
  return typeof value === "string" && Object.hasOwn(providers, value);
}

function readRunner(value: unknown, id: string): Runner {
  const raw = object(value, `Runner ${id}`);
  const { kind, provider, model, offpeakVerifiedThrough } = raw;
  if (kind === "antigravity") throw new Error(`${id}: Antigravity submits to the queue. Choose a runner with a verified billing route.`);
  if (!isRunnerKind(kind)) throw new Error(`Unknown runner kind for ${id}`);
  if (!isProvider(provider)) {
    if (isRateId(provider)) throw new Error(`${provider} is preview-only. Use rates to inspect its window.`);
    throw new Error(`Unknown provider for ${id}`);
  }
  const supported: Provider[] = runnerProviders[kind];
  if (!supported.includes(provider)) throw new Error(`${id}: ${kind} supports ${supported.join(", ")}`);
  if (typeof model !== "string" || !providers[provider].models.test(model)) throw new Error(`Invalid model for ${id} (${provider})`);
  if (raw.modelCatalog !== undefined && kind !== "codex") throw new Error(`${id}: modelCatalog is a Codex setting`);
  if (raw.sandboxLauncher !== undefined && kind !== "pi" && kind !== "claude" && kind !== "minimax-code") {
    throw new Error(`${id}: sandboxLauncher is supported by pi, Claude Code and MiniMax Code`);
  }
  if (offpeakVerifiedThrough !== undefined && !validDate(offpeakVerifiedThrough)) {
    throw new Error(`${id}.offpeakVerifiedThrough must be a valid YYYY-MM-DD date`);
  }
  if (provider !== "minimax-code-plan" && (raw.minimaxDataDir !== undefined || offpeakVerifiedThrough !== undefined)) {
    throw new Error(`${id}: minimaxDataDir and offpeakVerifiedThrough require minimax-code-plan`);
  }
  return {
    kind, provider, model,
    executable: absolute(raw.executable, `${id}.executable`),
    modelCatalog: raw.modelCatalog === undefined ? undefined : absolute(raw.modelCatalog, `${id}.modelCatalog`),
    sandboxLauncher: raw.sandboxLauncher === undefined ? undefined : absolute(raw.sandboxLauncher, `${id}.sandboxLauncher`),
    minimaxDataDir: raw.minimaxDataDir === undefined ? undefined : absolute(raw.minimaxDataDir, `${id}.minimaxDataDir`),
    offpeakVerifiedThrough,
  };
}

function readConfig(root: string): Config {
  const raw = object(readJson(path.join(root, "config.json")), "config.json");
  const holidays = raw.deepseekHolidays ?? [];
  if (!Array.isArray(holidays) || !holidays.every(validDate)) throw new Error("deepseekHolidays must contain valid YYYY-MM-DD dates");
  if (raw.runners === undefined) {
    const legacy = readRunner({ ...raw, kind: "codex", executable: raw.codexPath }, "codex");
    return { defaultRunner: "codex", runners: new Map([["codex", legacy]]), deepseekHolidays: holidays };
  }
  const runners = new Map<string, Runner>();
  for (const [id, value] of Object.entries(object(raw.runners, "runners"))) {
    if (!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(id)) throw new Error(`Invalid runner ID: ${id}`);
    runners.set(id, readRunner(value, id));
  }
  if (typeof raw.defaultRunner !== "string" || !runners.has(raw.defaultRunner)) throw new Error("defaultRunner must name a configured runner");
  return { defaultRunner: raw.defaultRunner, runners, deepseekHolidays: holidays };
}

function deadlineMinute(value: unknown): number {
  if (value === undefined || value === "24:00") return 24 * 60;
  if (typeof value !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new Error("deadline must be HH:MM in Beijing time");
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
}

function taskArray(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${label} must contain a task array`);
  return value;
}

function parseTasks(raw: unknown[], config: Config): Task[] {
  const ids = new Set<string>();
  return raw.map<Task>((entry, index) => {
    const task = object(entry, `Task ${index + 1}`);
    const { id, prompt, maxMinutes } = task;
    const sandbox = task.sandbox ?? "read-only";
    if (typeof id !== "string" || !/^[a-z0-9][a-z0-9_-]{0,79}$/.test(id) || ids.has(id)) throw new Error(`Invalid or duplicate task ID at item ${index + 1}`);
    ids.add(id);
    if (typeof prompt !== "string" || !prompt.trim()) throw new Error(`${id} needs a non-empty prompt`);
    if (typeof maxMinutes !== "number" || !Number.isInteger(maxMinutes) || maxMinutes < 1 || maxMinutes > 1440) throw new Error(`${id} needs maxMinutes in the range 1–1440`);
    if (sandbox !== "read-only" && sandbox !== "workspace-write") throw new Error(`Invalid sandbox for ${id}`);
    if (task.codingTask !== undefined && typeof task.codingTask !== "boolean") throw new Error(`${id}.codingTask must be a boolean`);
    const runnerId = task.runner ?? config.defaultRunner;
    const runner = typeof runnerId === "string" ? config.runners.get(runnerId) : undefined;
    if (typeof runnerId !== "string" || !runner) throw new Error(`${id} names an unknown runner`);
    return {
      id, prompt, maxMinutes, sandbox, runnerId, runner, codingTask: task.codingTask === true,
      cwd: absolute(task.cwd, `${id}.cwd`), deadline: deadlineMinute(task.deadline),
    };
  }).sort((a, b) => a.deadline - b.deadline);
}

function readTasks(root: string, date: string, config: Config): Task[] {
  const file = path.join(root, `${date}.json`);
  const existing = readJson(file);
  return existing === undefined ? [] : parseTasks(taskArray(existing, file), config);
}

function enqueue(root: string, date: string, config: Config, input: string): void {
  const added = taskArray(readJson(path.resolve(input)), input);
  const ids = parseTasks(added, config).map((task) => task.id);
  const file = path.join(root, `${date}.json`);
  const lock = path.join(root, `plan-${date}.lock`);
  try {
    mkdirSync(lock, { mode: 0o700 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") throw new Error(`Plan is being edited: ${lock}`);
    throw error;
  }
  const temporary = path.join(lock, "plan.json");
  try {
    const existing = readJson(file);
    const combined = [...(existing === undefined ? [] : taskArray(existing, file)), ...added];
    parseTasks(combined, config);
    writeJson(temporary, combined);
    renameSync(temporary, file);
  } finally {
    if (fileInfo(temporary)) unlinkSync(temporary);
    rmdirSync(lock);
  }
  print({ date, added: ids });
}

function beijingTime(timestamp: number): string {
  return new Date(timestamp + beijingOffset).toISOString().replace("Z", "+08:00");
}

function rateWindows(rate: Rate, date: string, midnight: number, holidays: string[], guardMinute = 1): Slot[] {
  const weekday = new Date(midnight + beijingOffset).getUTCDay();
  if ((rate.weekdaysOnly && (weekday === 0 || weekday === 6)) || (rate.holidaysOff && holidays.includes(date))) {
    return [{ start: midnight, end: midnight + day }];
  }
  const slots: Slot[] = [];
  let start = midnight;
  for (const [peakStart, peakEnd] of rate.peak) {
    const end = midnight + (peakStart * 60 - guardMinute) * minute;
    if (start < end) slots.push({ start, end });
    start = midnight + peakEnd * 60 * minute;
  }
  if (start < midnight + day) slots.push({ start, end: midnight + day });
  return slots;
}

function nextSlot(task: Task, windows: Slot[], midnight: number, now: number): Slot | undefined {
  const deadline = midnight + task.deadline * minute;
  for (const window of windows) {
    const start = Math.max(now, window.start);
    const end = Math.min(deadline, window.end);
    if (end - start >= task.maxMinutes * minute) return { start, end };
  }
  return undefined;
}

function fileInfo(file: string) {
  try {
    return statSync(file);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") return undefined;
    throw error;
  }
}

function canAccess(file: string, mode: number): boolean {
  try {
    accessSync(file, mode);
    return Boolean(fileInfo(file)?.isFile());
  } catch (error) {
    if (["ENOENT", "ENOTDIR", "EACCES", "EPERM"].includes((error as NodeJS.ErrnoException).code ?? "")) return false;
    throw error;
  }
}

function runnerBlock(task: Task, date: string): string | undefined {
  const runner = task.runner;
  if (runner.provider === "minimax-code-plan") {
    if (!runner.offpeakVerifiedThrough || runner.offpeakVerifiedThrough < date) return "blocked-minimax-offpeak-unverified";
    if (!runner.minimaxDataDir || !fileInfo(runner.minimaxDataDir)?.isDirectory()) return "blocked-minimax-profile";
  }
  if (runner.provider === "mimo-token-plan" && !task.codingTask) return "blocked-mimo-coding-only";
  if (!fileInfo(task.cwd)?.isDirectory()) return "blocked-workspace";
  if (!canAccess(runner.executable, constants.X_OK)) return "blocked-runner";
  if (runner.modelCatalog && !canAccess(runner.modelCatalog, constants.R_OK)) return "blocked-model-catalog";
  if (needsLauncher(task) && (!runner.sandboxLauncher || !canAccess(runner.sandboxLauncher, constants.X_OK))) {
    return `blocked-${runner.kind}-sandbox`;
  }
  return undefined;
}

function needsLauncher(task: Task): boolean {
  const kind = task.runner.kind;
  return kind === "minimax-code" || (task.sandbox === "workspace-write" && (kind === "pi" || kind === "claude"));
}

function inspect(folder: string, task: Task, windows: Slot[], midnight: number, date: string, now: number) {
  const { runner, runnerId } = task;
  const identity = { id: task.id, runner: runnerId, kind: runner.kind, provider: runner.provider, model: runner.model };
  const run = path.join(folder, task.id);
  if (fileInfo(run)) {
    const receipt = readJson(path.join(run, "receipt.json")) as Outcome | undefined;
    const started = readJson(path.join(run, "started.json")) as Partial<typeof identity> | undefined;
    return { ...identity, ...started, id: task.id, status: receipt?.status ?? "unresolved", run };
  }

  const slot = nextSlot(task, windows, midnight, now);
  if (!slot) return { ...identity, status: "no-window-before-deadline" };
  const blocked = runnerBlock(task, date);
  const provider = providers[runner.provider];
  const key = "key" in provider ? process.env[provider.key]?.trim() : undefined;
  const keyStatus = "key" in provider && !key ? "blocked-missing-key" :
    runner.provider === "mimo-token-plan" && !subscriptionKeyPattern.test(key ?? "") ? "blocked-invalid-subscription-key" : "ready";
  const status = blocked ?? (slot.start > now ? "waiting" : keyStatus);
  return { ...identity, status, earliestStart: beijingTime(slot.start), cutoff: beijingTime(slot.end) };
}

function writeJson(file: string, value: unknown): void {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600, flag: "wx" });
}

function codexArgs(runner: Runner, task: Task, resultFile: string): string[] {
  const provider = providers[runner.provider as "deepseek-api" | "glm-coding-plan"];
  const id = "offpeak_worker";
  const prefix = `model_providers.${id}`;
  const args = [
    "exec", "--ignore-user-config", "--ephemeral", "--skip-git-repo-check", "--color", "never",
    "--model", runner.model, "--sandbox", task.sandbox, "--output-last-message", resultFile,
    "-c", `model_provider=${JSON.stringify(id)}`,
    "-c", `${prefix}.name=${JSON.stringify(runner.provider)}`,
    "-c", `${prefix}.base_url=${JSON.stringify(provider.responsesUrl)}`,
    "-c", `${prefix}.env_key=${JSON.stringify(provider.key)}`,
    "-c", `${prefix}.wire_api="responses"`,
    "-c", `${prefix}.requires_openai_auth=false`,
    "-c", 'approval_policy="never"',
    "-c", 'web_search="disabled"',
    "-c", `shell_environment_policy.exclude=${JSON.stringify(apiKeys)}`,
  ];
  if (runner.modelCatalog) args.push("-c", `model_catalog_json=${JSON.stringify(runner.modelCatalog)}`);
  return [...args, "-"];
}

type Command = { executable: string; args: string[]; env: NodeJS.ProcessEnv; captureStdout: boolean };

function runnerCommand(task: Task, run: string, resultFile: string, prompt: string, privateRuntime: string | undefined): Command {
  const { runner } = task;
  const env = { ...process.env };
  const selected = providers[runner.provider];
  for (const key of apiKeys) {
    if (!("key" in selected) || key !== selected.key) delete env[key];
  }

  switch (runner.kind) {
    case "codex":
      return { executable: runner.executable, args: codexArgs(runner, task, resultFile), env, captureStdout: false };
    case "pi": {
      const provider = providers[runner.provider as "deepseek-api" | "glm-coding-plan"];
      if (provider.piKey !== provider.key) {
        env[provider.piKey] = env[provider.key];
        delete env[provider.key];
      }
      const agentDir = path.join(run, "pi-agent");
      mkdirSync(agentDir, { mode: 0o700 });
      writeJson(path.join(agentDir, "models.json"), {
        providers: {
          [provider.piProvider]: {
            baseUrl: provider.completionsUrl, api: "openai-completions",
            models: [{ id: runner.model, name: runner.model, input: ["text"], reasoning: true, contextWindow: 131072, maxTokens: 16384 }],
          },
        },
      });
      const allowWrite = task.sandbox === "workspace-write";
      const args = [
        "--agent-dir", agentDir, "--print", "--offline", "--no-session", "--no-extensions", "--no-mcp", "--no-approve",
        "--provider", provider.piProvider, "--model", runner.model, "--tools", allowWrite ? "read,grep,find,ls,edit,write" : "read,grep,find,ls",
      ];
      return { executable: runner.executable, args, env, captureStdout: true };
    }
    case "dsh": {
      const provider = providers["deepseek-api"];
      const dshHome = path.join(run, "dsh-home");
      mkdirSync(dshHome, { mode: 0o700 });
      const overlay = path.join(run, "dsh.patch.yml");
      // Cordis accepts a JSON array as YAML. The overlay outranks the shipped defaults.
      writeJson(overlay, [
        { id: "agent-default-model", config: { provider: "deepseek-official", model: runner.model } },
        { id: "llm-deepseek", config: { baseURL: provider.messagesUrl, apiKeyEnv: provider.key } },
        { id: "session-log-deepseek", config: { enabled: false } },
      ]);
      env.DSH_HOME = dshHome;
      env.DSH_PERMISSION_MODE = task.sandbox;
      return { executable: runner.executable, args: ["--profile", "headless", "--patch", overlay, "--permission-mode", task.sandbox], env, captureStdout: true };
    }
    case "claude": {
      const provider = providers[runner.provider as ApiProvider];
      env.CLAUDE_CONFIG_DIR = path.join(run, "claude-config");
      mkdirSync(env.CLAUDE_CONFIG_DIR, { mode: 0o700 });
      delete env.ANTHROPIC_API_KEY;
      delete env.CLAUDE_CODE_OAUTH_TOKEN;
      env.ANTHROPIC_AUTH_TOKEN = env[provider.key]?.trim();
      delete env[provider.key];
      env.ANTHROPIC_BASE_URL = provider.messagesUrl;
      for (const name of ["ANTHROPIC_MODEL", "ANTHROPIC_DEFAULT_OPUS_MODEL", "ANTHROPIC_DEFAULT_SONNET_MODEL", "ANTHROPIC_DEFAULT_HAIKU_MODEL", "ANTHROPIC_DEFAULT_FABLE_MODEL", "CLAUDE_CODE_SUBAGENT_MODEL", "ANTHROPIC_SMALL_FAST_MODEL"]) env[name] = runner.model;
      for (const name of ["CLAUDE_CODE_USE_BEDROCK", "CLAUDE_CODE_USE_VERTEX", "CLAUDE_CODE_USE_FOUNDRY", "ANTHROPIC_CUSTOM_HEADERS", "ANTHROPIC_API_KEY_HELPER", "CLAUDE_CODE_ENTRYPOINT"]) delete env[name];
      env.CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC = "1";
      const write = task.sandbox === "workspace-write";
      return { executable: runner.executable, args: [
        "--bare", "--print", "--no-session-persistence", "--output-format", "text", "--model", runner.model,
        "--permission-mode", write ? "acceptEdits" : "dontAsk", "--permission-prompts", "none",
        "--tools", write ? "Read,Glob,Grep,Edit,Write" : "Read,Glob,Grep",
      ], env, captureStdout: true };
    }
    case "minimax-code": {
      delete env.MINIMAX_API_KEY;
      const args = [
        "exec", "--input", "-", "--advisor", "off",
        "--permission", "smart", "--no-ptc", "--output-last-message", resultFile,
      ];
      if (runner.provider === "minimax-code-plan") {
        env.MINIMAX_DATA_DIR = runner.minimaxDataDir;
        delete env.MAVIS_DATA_DIR;
        return { executable: runner.executable, args: [...args, "--model", `minimax/${runner.model}`], env, captureStdout: false };
      }
      const provider = providers["deepseek-api"];
      if (!privateRuntime) throw new Error("Missing MiniMax Code runtime directory");
      const settings = path.join(privateRuntime, "config.yaml");
      const id = "offpeak-deepseek";
      const model = `custom_provider:${id}/${runner.model}`;
      // MiniMax Code expects a literal key in its custom-provider config.
      writeJson(settings, {
        defaultModel: model,
        custom_provider: {
          [id]: {
            name: "DeepSeek Off-peak", api: "openai-completions",
            options: { baseURL: provider.completionsUrl, apiKey: env[provider.key] },
            models: { [runner.model]: {} },
          },
        },
        sessionTitle: { enabled: false },
      });
      delete env[provider.key];
      env.MINIMAX_DATA_DIR = privateRuntime;
      return { executable: runner.executable, args: [
        ...args, "--config", settings, "--model", model,
      ], env, captureStdout: false };
    }
    case "grok-build": {
      const provider = providers["deepseek-api"];
      const grokHome = path.join(run, "grok-home");
      mkdirSync(grokHome, { mode: 0o700 });
      env.GROK_HOME = grokHome;
      for (const name of Object.keys(env)) {
        if ((name.startsWith("GROK_") && name !== "GROK_HOME") || name === "XAI_API_KEY") delete env[name];
      }
      env.GROK_CURSOR_MCPS_ENABLED = "0";
      env.GROK_CLAUDE_MCPS_ENABLED = "0";
      env.GROK_CURSOR_HOOKS_ENABLED = "0";
      env.GROK_CLAUDE_HOOKS_ENABLED = "0";
      const model = "offpeak-deepseek";
      writeFileSync(path.join(grokHome, "config.toml"), [
        "[models]", `default = ${JSON.stringify(model)}`, `allowed_models = [${JSON.stringify(model)}]`,
        `session_summary = ${JSON.stringify(model)}`, `image_description = ${JSON.stringify(model)}`, "",
        `[model.${model}]`, `model = ${JSON.stringify(runner.model)}`,
        `base_url = ${JSON.stringify(provider.completionsUrl)}`, `env_key = ${JSON.stringify(provider.key)}`,
        'api_backend = "chat_completions"', "",
      ].join("\n"), { flag: "wx", mode: 0o600 });
      const promptFile = path.join(run, "prompt.txt");
      writeFileSync(promptFile, prompt, { flag: "wx", mode: 0o600 });
      const write = task.sandbox === "workspace-write";
      if (!write) env.GROK_WRITE_FILE = "0";
      return { executable: runner.executable, args: [
        "--no-auto-update", "--prompt-file", promptFile, "--model", model, "--output-format", "plain",
        "--sandbox", write ? "workspace" : "read-only", "--permission-mode", write ? "acceptEdits" : "dontAsk",
        "--tools", write ? "read_file,grep,list_dir,search_replace,write_file" : "read_file,grep,list_dir",
      ], env, captureStdout: true };
    }
  }
}

async function execute(task: Task, run: string, stopAt: number): Promise<Outcome> {
  const resultFile = path.join(run, "result.md");
  const prompt = `${task.prompt}\n\n按任务授权范围工作。最终回复说明实际交付物、验证结果和仍需处理的事项。`;
  const privateRuntime = task.runner.kind === "minimax-code" && task.runner.provider === "deepseek-api"
    ? mkdtempSync(path.join(tmpdir(), "offpeak-minimax-")) : undefined;
  let stderr: number | undefined;
  let stdout: number | "ignore" = "ignore";
  try {
    const command = runnerCommand(task, run, resultFile, prompt, privateRuntime);
    const launcher = needsLauncher(task) ? task.runner.sandboxLauncher : undefined;
    if (launcher) {
      command.env.OFFPEAK_TASK_SANDBOX = task.sandbox;
      command.env.OFFPEAK_RUN_STATE = run;
    }
    stderr = openSync(path.join(run, "stderr.log"), "wx", 0o600);
    if (command.captureStdout) stdout = openSync(resultFile, "wx", 0o600);
    if (Date.now() >= stopAt) return { status: "timed-out", exitCode: null, signal: null };
    const child = spawn(launcher ?? command.executable, launcher ? [command.executable, ...command.args] : command.args, {
      cwd: task.cwd, env: command.env, detached: true, stdio: ["pipe", stdout, stderr],
    });
    const { stopped, exitCode, signal } = await new Promise<{
      stopped?: "timed-out" | "interrupted";
      exitCode: number | null;
      signal: string | null;
    }>((resolve) => {
      let stopped: "timed-out" | "interrupted" | undefined;
      function stop(reason: NonNullable<typeof stopped>) {
        stopped ??= reason;
        if (!child.pid) return;
        try {
          process.kill(-child.pid, "SIGKILL");
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error;
        }
      }
      const interrupt = () => stop("interrupted");
      const timer = setTimeout(() => stop("timed-out"), Math.max(0, stopAt - Date.now()));
      process.on("SIGINT", interrupt);
      process.on("SIGTERM", interrupt);
      child.on("error", () => { /* The close event records the failed launch. */ });
      child.stdin?.on("error", () => { /* The child may exit before reading the prompt. */ });
      child.on("close", (exitCode, signal) => {
        clearTimeout(timer);
        process.off("SIGINT", interrupt);
        process.off("SIGTERM", interrupt);
        resolve({ stopped, exitCode, signal });
      });
      child.stdin?.end(task.runner.kind === "grok-build" ? undefined : prompt);
    });
    const status = stopped ?? (exitCode === 0 && (fileInfo(resultFile)?.size ?? 0) > 0 ? "finished" : "failed");
    return { status, exitCode, signal };
  } finally {
    if (stdout !== "ignore") closeSync(stdout);
    if (stderr !== undefined) closeSync(stderr);
    if (privateRuntime) rmSync(privateRuntime, { recursive: true, force: true });
  }
}

function print(value: unknown): void {
  console.log(JSON.stringify(value, null, 2));
}

async function main(): Promise<void> {
  const [mode, ...args] = process.argv.slice(2);
  const usage = "worker.ts rates [--at ISO_TIMESTAMP] | enqueue QUEUE_DIR TASKS_JSON [--date YYYY-MM-DD] | status QUEUE_DIR [--at ISO_TIMESTAMP] | run QUEUE_DIR";
  if (mode === "--help") {
    console.log(usage);
    return;
  }
  const [directory, ...options] = args;
  const timing = mode === "rates" ? args : options;
  const preview = (mode === "status" || mode === "rates") && timing.length === 2 && timing[0] === "--at";
  const datedEnqueue = mode === "enqueue" && options.length === 3 && options[1] === "--date";
  const valid = (mode === "rates" && !args.length) ||
    (Boolean(directory) && ((mode === "enqueue" && options.length === 1) ||
      ((mode === "run" || mode === "status") && !options.length))) || preview || datedEnqueue;
  if (!valid) throw new Error(`Usage: ${usage}`);
  const now = preview ? Date.parse(timing[1]) : Date.now();
  if (!Number.isFinite(now) || (preview && !/(?:Z|[+-]\d{2}:\d{2})$/.test(timing[1]))) throw new Error("--at needs a timestamp with an explicit timezone");
  const date = beijingTime(now).slice(0, 10);
  const midnight = Date.parse(`${date}T00:00:00+08:00`);
  if (mode === "rates") {
    print({
      date, timezone: "Asia/Shanghai", checkedOn: ratesCheckedOn,
      rules: Object.entries<Rate>(rates).map(([id, rate]) => ({
        id, discount: rate.discount, source: rate.source,
        execution: rate.previewOnly ? "preview-only" : id === "minimax-code-plan" ? "requires-verified-profile" : "supported",
        expiresByAnnouncement: rate.expiresByAnnouncement ?? false,
        holidayCalendar: rate.holidaysOff ? "deepseekHolidays" : undefined,
        windows: rateWindows(rate, date, midnight, [], 0)
          .map(({ start, end }) => ({ start: beijingTime(start), end: beijingTime(end) })),
      })),
    });
    return;
  }
  const root = path.resolve(directory);
  const config = readConfig(root);
  if (mode === "enqueue") {
    const targetDate = datedEnqueue ? options[2] : date;
    if (!validDate(targetDate) || targetDate < date) throw new Error("--date must be a valid Beijing date on or after today");
    enqueue(root, targetDate, config, options[0]);
    return;
  }
  let tasks = readTasks(root, date, config);
  const folder = path.join(root, "runs", date);
  const windows = new Map(Object.keys(providers).filter(isProvider).map((provider) =>
    [provider, rateWindows(rates[provider], date, midnight, config.deepseekHolidays)] as const));
  const defaultRunner = config.runners.get(config.defaultRunner)!;
  const lock = path.join(root, "worker.lock");
  const inspectTask = (task: Task, at: number) => inspect(folder, task, windows.get(task.runner.provider)!, midnight, date, at);
  const report = () => {
    const checkedAt = preview ? now : Date.now();
    return {
      date, defaultRunner: config.defaultRunner, provider: defaultRunner.provider, model: defaultRunner.model,
      locked: Boolean(fileInfo(lock)), tasks: tasks.map((task) => inspectTask(task, checkedAt)),
    };
  };
  const initial = report();
  if (mode === "status" || !initial.tasks.some((task) => task.status === "ready")) {
    print(initial);
    if (mode === "run" && initial.tasks.some((task) => task.status.startsWith("blocked-"))) process.exitCode = 1;
    return;
  }
  if (process.platform !== "darwin" && process.platform !== "linux") throw new Error("run requires macOS or Linux");

  try {
    mkdirSync(lock, { mode: 0o700 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    print(report());
    return;
  }
  const owner = path.join(lock, "owner.json");
  try {
    writeJson(owner, { pid: process.pid, startedAt: beijingTime(Date.now()) });
    for (;;) {
      const start = Date.now();
      const task = tasks.find((item) => inspectTask(item, start).status === "ready");
      if (!task) break;
      const run = path.join(folder, task.id);
      const stopAt = start + task.maxMinutes * minute;
      mkdirSync(folder, { recursive: true, mode: 0o700 });
      mkdirSync(run, { mode: 0o700 });
      const { runner } = task;
      writeJson(path.join(run, "started.json"), {
        runner: task.runnerId, kind: runner.kind, provider: runner.provider, model: runner.model,
        startedAt: beijingTime(start), stopAt: beijingTime(stopAt),
      });
      const outcome = await execute(task, run, stopAt);
      const temporary = path.join(run, "receipt.tmp");
      writeJson(temporary, { ...outcome, endedAt: beijingTime(Date.now()) });
      renameSync(temporary, path.join(run, "receipt.json"));
      if (outcome.status !== "finished") process.exitCode = 1;
      if (outcome.status === "interrupted") break;
      tasks = readTasks(root, date, config);
    }
  } finally {
    if (fileInfo(owner)) unlinkSync(owner);
    rmdirSync(lock);
  }
  const final = report();
  if (final.tasks.some((task) => task.status.startsWith("blocked-"))) process.exitCode = 1;
  print(final);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
