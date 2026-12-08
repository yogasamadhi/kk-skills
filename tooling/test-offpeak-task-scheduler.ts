import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const root = mkdtempSync(path.join(tmpdir(), "offpeak-"));
const worker = path.join(root, "worker.ts");
const clock = path.join(root, "clock.cjs");
const runner = path.join(root, "fake-agent");
const wrapper = path.join(root, "fake-sandbox");
const minimaxProfile = path.join(root, "minimax-profile");
const launches = path.join(root, "launches.jsonl");
const friday = "2026-12-04";
const saturday = "2026-12-05";
const keyEnv = {
  ...process.env, DEEPSEEK_API_KEY: "fake-deepseek", GLM_CODING_PLAN_API_KEY: "fake-glm",
  MIMO_TOKEN_PLAN_API_KEY: "tp-fixture", MINIMAX_API_KEY: "fake-minimax-payg",
};

function writeJson(file: string, value: unknown) {
  writeFileSync(path.join(root, file), JSON.stringify(value));
}

function task(id: string, deadline = "24:00", maxMinutes = 20) {
  return { id, cwd: root, prompt: id, deadline, maxMinutes };
}

function config(provider = "deepseek-api", deepseekHolidays: string[] = []) {
  writeJson("config.json", { provider, deepseekHolidays, codexPath: runner, model: provider === "deepseek-api" ? "deepseek-flash" : "glm-5.4" });
}

function call(args: string[], time: string, env: NodeJS.ProcessEnv = keyEnv) {
  return spawnSync(process.execPath, ["--experimental-strip-types", "--require", clock, worker, ...args], {
    encoding: "utf8", env: { ...env, OFFPEAK_TEST_CLOCK: time }, timeout: 8000,
  });
}

function status(time: string) {
  const result = call(["status", root, "--at", time], `${friday}T18:00:00+08:00`);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout).tasks;
}

try {
  copyFileSync("skills/offpeak-task-scheduler/scripts/worker.ts", worker);
  writeFileSync(clock, `
    Date.now = () => Date.parse(process.env.OFFPEAK_TEST_CLOCK);
    if (process.env.OFFPEAK_TEST_FAST_TIMEOUT) {
      const schedule = global.setTimeout;
      global.setTimeout = (callback, delay, ...args) => schedule(callback, Math.min(delay, 300), ...args);
    }
  `);
  writeFileSync(runner, `#!/usr/bin/env node
    const fs = require('node:fs');
    const path = require('node:path');
    const args = process.argv.slice(2);
    const argValue = (flag) => args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined;
    const prompt = fs.readFileSync(argValue('--prompt-file') || 0, 'utf8').split('\\n')[0];
    const agentDir = argValue('--agent-dir');
    const overlay = argValue('--patch');
    const output = argValue('--output-last-message');
    const minimaxDir = argValue('--config') && process.env.MINIMAX_DATA_DIR;
    const minimaxProvider = minimaxDir && JSON.parse(fs.readFileSync(argValue('--config'))).custom_provider['offpeak-deepseek'];
    const grokConfig = argValue('--prompt-file') && fs.readFileSync(path.join(process.env.GROK_HOME, 'config.toml'), 'utf8');
    fs.appendFileSync(${JSON.stringify(launches)}, JSON.stringify({
      prompt, args, deepseek: !!process.env.DEEPSEEK_API_KEY, glm: !!process.env.GLM_CODING_PLAN_API_KEY,
      piGlm: process.env.ZAI_CODING_CN_API_KEY === 'fake-glm',
      piConfig: agentDir && JSON.parse(fs.readFileSync(path.join(agentDir, 'models.json'))),
      dshConfig: overlay && JSON.parse(fs.readFileSync(overlay)),
      dshHome: overlay && process.env.DSH_HOME,
      isolated: !!process.env.OFFPEAK_TEST_ISOLATED,
      sandbox: process.env.OFFPEAK_TASK_SANDBOX,
      anthropicBase: process.env.ANTHROPIC_BASE_URL,
      claudeGlm: process.env.ANTHROPIC_AUTH_TOKEN === 'fake-glm',
      claudeMimo: process.env.ANTHROPIC_AUTH_TOKEN === 'tp-fixture',
      minimaxDir, minimaxBase: minimaxProvider?.options.baseURL, minimaxKey: minimaxProvider?.options.apiKey === 'fake-deepseek',
      minimaxProfile: argValue('--model')?.startsWith('minimax/') && process.env.MINIMAX_DATA_DIR,
      minimaxPaygKey: !!process.env.MINIMAX_API_KEY,
      mimoKey: !!process.env.MIMO_TOKEN_PLAN_API_KEY,
      grokConfig, xai: !!process.env.XAI_API_KEY,
    }) + '\\n');
    if (prompt === 'timeout') setInterval(() => {}, 1000);
    else if (prompt === 'fail') process.exitCode = 3;
    else setTimeout(() => output ? fs.writeFileSync(output, 'mock deliverable') : process.stdout.write('mock deliverable'), 100);
  `, { mode: 0o700 });
  writeFileSync(wrapper, '#!/bin/sh\nOFFPEAK_TEST_ISOLATED=1 exec "$@"\n', { mode: 0o700 });

  config();
  writeJson(`${friday}.json`, [task("sample")]);
  writeJson(`${saturday}.json`, [task("weekend")]);
  assert.equal(status(`${friday}T08:39:00+08:00`)[0].status, "ready");
  assert.equal(status(`${friday}T08:39:01+08:00`)[0].earliestStart, `${friday}T12:00:00.000+08:00`);
  assert.equal(status(`${friday}T01:00:00Z`)[0].status, "waiting");
  assert.equal(status(`${friday}T12:00:00+08:00`)[0].status, "ready");
  assert.equal(status(`${friday}T14:00:00+08:00`)[0].earliestStart, `${friday}T18:00:00.000+08:00`);
  assert.equal(status(`${friday}T18:00:00+08:00`)[0].status, "ready");
  assert.equal(status(`${saturday}T14:00:00+08:00`)[0].status, "ready");
  assert.equal(status(`${saturday}T23:45:00+08:00`)[0].status, "no-window-before-deadline");
  config("deepseek-api", [friday]);
  assert.equal(status(`${friday}T09:30:00+08:00`)[0].status, "ready");
  config("glm-coding-plan", [friday]);
  assert.equal(status(`${friday}T09:30:00+08:00`)[0].status, "ready");
  assert.equal(status(`${friday}T17:59:59+08:00`)[0].status, "waiting");

  config();
  const overnight = `${friday}T19:00:00+08:00`;
  assert.equal(call(["run", root], `${friday}T14:30:00+08:00`).status, 0);
  assert.equal(call(["run", root, "--at", overnight], overnight).status, 1);
  const missing = call(["run", root], overnight, { ...keyEnv, DEEPSEEK_API_KEY: "" });
  assert.equal(missing.status, 1);
  assert.equal(JSON.parse(missing.stdout).tasks[0].status, "blocked-missing-key");
  assert.equal(existsSync(launches), false);
  assert.equal(existsSync(path.join(root, "runs")), false);

  writeJson(`${friday}.json`, [task("later"), task("past", "17:00"), task("earlier", "20:00")]);
  const launch = () => promisify(execFile)(process.execPath, ["--experimental-strip-types", "--require", clock, worker, "run", root], {
    env: { ...keyEnv, OFFPEAK_TEST_CLOCK: overnight }, timeout: 8000,
  });
  await Promise.all([launch(), launch()]);
  assert.equal(call(["run", root], overnight).status, 0);
  let history = readFileSync(launches, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(history.map((entry) => entry.prompt), ["earlier", "later"]);
  assert(history[0].args.includes('model_providers.offpeak_worker.base_url="https://api.deepseek.com/"'));
  assert(history[0].args.includes("read-only"));
  assert(history[0].deepseek && !history[0].glm);
  const runs = path.join(root, "runs", friday);
  assert.equal(readFileSync(path.join(runs, "earlier", "result.md"), "utf8"), "mock deliverable");
  assert.deepEqual(status(overnight).map((entry: { status: string }) => entry.status), ["no-window-before-deadline", "finished", "finished"]);

  config("glm-coding-plan");
  writeJson(`${friday}.json`, [task("fail"), task("timeout")]);
  const failure = call(["run", root], overnight, { ...keyEnv, OFFPEAK_TEST_FAST_TIMEOUT: "1" });
  assert.equal(failure.status, 1, failure.stderr);
  assert.deepEqual(JSON.parse(failure.stdout).tasks.map((entry: { status: string }) => entry.status), ["failed", "timed-out"]);
  assert.equal(call(["run", root], overnight).status, 0);
  history = readFileSync(launches, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(history.map((entry) => entry.prompt), ["earlier", "later", "fail", "timeout"]);
  assert(history[2].args.includes('model_providers.offpeak_worker.base_url="https://open.bigmodel.cn/api/v1"'));
  assert(history[2].glm && !history[2].deepseek);
  assert.equal(existsSync(path.join(root, "worker.lock")), false);

  const mixed = {
    defaultRunner: "codex-deepseek",
    runners: {
      "codex-deepseek": { kind: "codex", executable: runner, provider: "deepseek-api", model: "deepseek-flash" },
      "pi-glm": { kind: "pi", executable: runner, provider: "glm-coding-plan", model: "glm-5.4" },
      "pi-isolated": { kind: "pi", executable: runner, provider: "deepseek-api", model: "deepseek-flash", sandboxLauncher: wrapper },
      "dsh-pro": { kind: "dsh", executable: runner, provider: "deepseek-api", model: "deepseek-v4-pro" },
      "missing-cli": { kind: "pi", executable: path.join(root, "missing"), provider: "glm-coding-plan", model: "glm-5.4" },
    },
  };
  writeJson("config.json", mixed);
  writeJson(`${friday}.json`, [
    task("codex-mixed"),
    { ...task("pi-mixed"), runner: "pi-glm" },
    { ...task("dsh-mixed"), runner: "dsh-pro", sandbox: "workspace-write" },
    { ...task("pi-write"), runner: "pi-isolated", sandbox: "workspace-write" },
    { ...task("pi-without-sandbox"), runner: "pi-glm", sandbox: "workspace-write" },
    { ...task("missing"), runner: "missing-cli" },
  ]);
  const morning = `${friday}T09:30:00+08:00`;
  assert.deepEqual(status(morning).map((entry: { status: string }) => entry.status), [
    "waiting", "ready", "waiting", "waiting", "blocked-pi-sandbox", "blocked-runner",
  ]);
  const morningRun = call(["run", root], morning);
  assert.equal(morningRun.status, 1, morningRun.stderr);
  assert.deepEqual(JSON.parse(morningRun.stdout).tasks.map((entry: { status: string }) => entry.status), [
    "waiting", "finished", "waiting", "waiting", "blocked-pi-sandbox", "blocked-runner",
  ]);
  assert.equal(call(["run", root], overnight).status, 1);
  const newRuns = readFileSync(launches, "utf8").trim().split("\n").map((line) => JSON.parse(line)).slice(4);
  assert.deepEqual(newRuns.map((entry) => entry.prompt), ["pi-mixed", "codex-mixed", "dsh-mixed", "pi-write"]);
  const [pi, , dsh, piWrite] = newRuns;
  assert(pi.args.includes("--no-mcp") && pi.args.includes("read,grep,find,ls"));
  assert(pi.piGlm && !pi.glm && !pi.deepseek);
  assert.equal(pi.piConfig.providers["zai-coding-cn"].baseUrl, "https://open.bigmodel.cn/api/coding/paas/v4");
  assert.equal(pi.piConfig.providers["zai-coding-cn"].apiKey, undefined);
  assert.equal(pi.piConfig.providers["zai-coding-cn"].models[0].id, "glm-5.4");
  assert.deepEqual(dsh.args.slice(0, 2), ["--profile", "headless"]);
  assert.deepEqual(dsh.args.slice(-2), ["--permission-mode", "workspace-write"]);
  assert(dsh.deepseek && !dsh.glm);
  assert.equal(dsh.dshHome, path.join(runs, "dsh-mixed", "dsh-home"));
  assert.deepEqual(dsh.dshConfig[0].config, { provider: "deepseek-official", model: "deepseek-v4-pro" });
  assert.equal(dsh.dshConfig[1].config.baseURL, "https://api.deepseek.com/anthropic");
  assert.equal(dsh.dshConfig[2].config.enabled, false);
  assert(piWrite.isolated && piWrite.args.includes("read,grep,find,ls,edit,write"));
  for (const id of ["pi-mixed", "codex-mixed", "dsh-mixed", "pi-write"]) {
    assert.equal(readFileSync(path.join(runs, id, "result.md"), "utf8"), "mock deliverable");
  }
  writeJson(`${friday}.json`, [{ ...task("pi-mixed"), runner: "dsh-pro" }]);
  assert.equal(status(overnight)[0].runner, "pi-glm");
  writeJson("config.json", { ...mixed, runners: { ...mixed.runners, unsupported: { ...mixed.runners["dsh-pro"], provider: "glm-coding-plan" } } });
  assert.match(call(["status", root], overnight).stderr, /dsh supports deepseek-api/);

  const extraRunners = {
    ...mixed.runners,
    "claude-glm": { kind: "claude", executable: runner, provider: "glm-coding-plan", model: "glm-5.4" },
    "minimax-deepseek": { kind: "minimax-code", executable: runner, provider: "deepseek-api", model: "deepseek-flash", sandboxLauncher: wrapper },
    "minimax-no-launcher": { kind: "minimax-code", executable: runner, provider: "deepseek-api", model: "deepseek-flash" },
    "grok-deepseek": { kind: "grok-build", executable: runner, provider: "deepseek-api", model: "deepseek-v4-pro" },
  };
  writeJson("config.json", { ...mixed, runners: extraRunners });
  writeJson(`${friday}.json`, []);
  writeJson("new-tasks.json", [
    { ...task("claude-read"), runner: "claude-glm" },
    { ...task("minimax-read"), runner: "minimax-deepseek" },
    { ...task("grok-write"), runner: "grok-deepseek", sandbox: "workspace-write" },
    { ...task("minimax-blocked"), runner: "minimax-no-launcher" },
    { ...task("claude-blocked"), runner: "claude-glm", sandbox: "workspace-write" },
  ]);
  const added = call(["enqueue", root, path.join(root, "new-tasks.json")], overnight);
  assert.equal(added.status, 0, added.stderr);
  assert.equal(JSON.parse(added.stdout).added.length, 5);
  assert.equal(call(["enqueue", root, path.join(root, "new-tasks.json")], overnight).status, 1);
  assert.equal(status(overnight).length, 5);
  const extra = call(["run", root], overnight, { ...keyEnv, XAI_API_KEY: "fixture-unused" });
  assert.equal(extra.status, 1, extra.stderr);
  assert.deepEqual(JSON.parse(extra.stdout).tasks.map((entry: { status: string }) => entry.status), [
    "finished", "finished", "finished", "blocked-minimax-code-sandbox", "blocked-claude-sandbox",
  ]);
  const extraRuns = readFileSync(launches, "utf8").trim().split("\n").map((line) => JSON.parse(line)).slice(8);
  assert.deepEqual(extraRuns.map((entry) => entry.prompt), ["claude-read", "minimax-read", "grok-write"]);
  const [claude, minimax, grok] = extraRuns;
  assert(claude.args.includes("--bare") && claude.args.includes("Read,Glob,Grep") && claude.claudeGlm && !claude.glm);
  assert.equal(claude.anthropicBase, "https://open.bigmodel.cn/api/anthropic");
  assert(minimax.isolated && minimax.minimaxKey && !minimax.deepseek && !existsSync(minimax.minimaxDir));
  assert.equal(minimax.sandbox, "read-only");
  assert.equal(minimax.minimaxBase, "https://api.deepseek.com");
  assert(grok.args.includes("workspace") && grok.args.includes("read_file,grep,list_dir,search_replace,write_file") && !grok.xai);
  assert.match(grok.grokConfig, /model = "deepseek-v4-pro"/);
  assert.match(grok.grokConfig, /env_key = "DEEPSEEK_API_KEY"/);
  writeJson("config.json", { ...mixed, runners: { ...extraRunners, agy: { kind: "antigravity" } } });
  assert.match(call(["status", root], overnight).stderr, /Antigravity submits to the queue/);

  const ratePreview = call(["rates", "--at", `${saturday}T23:00:00+08:00`], overnight);
  assert.equal(ratePreview.status, 0, ratePreview.stderr);
  const rateList = JSON.parse(ratePreview.stdout).rules;
  const byId = Object.fromEntries(rateList.map((entry: { id: string }) => [entry.id, entry]));
  const times = (id: string) => byId[id].windows.map(({ start, end }: { start: string; end: string }) =>
    [start.slice(11, 16), end.slice(11, 16)]);
  assert.deepEqual(times("minimax-code-plan"), [["00:00", "09:00"], ["23:00", "00:00"]]);
  assert.deepEqual(times("mimo-token-plan"), [["00:00", "08:00"]]);
  assert.deepEqual(times("bailian-token-plan-team"), [["00:00", "08:00"], ["22:00", "00:00"]]);
  assert.deepEqual(times("qianfan-token-plan-enterprise"), [["00:00", "08:00"], ["21:00", "00:00"]]);
  assert.deepEqual(times("tencent-tokenhub-api"), [["00:00", "00:00"]]);
  assert.equal(byId["bailian-token-plan-personal"].execution, "preview-only");
  writeJson("config.json", {
    ...mixed, runners: { ...mixed.runners, preview: { ...extraRunners["claude-glm"], provider: "bailian-token-plan-team" } },
  });
  assert.match(call(["status", root], overnight).stderr, /preview-only/);

  mkdirSync(minimaxProfile, { mode: 0o700 });
  const native = {
    kind: "minimax-code", executable: runner, provider: "minimax-code-plan", model: "MiniMax-M4",
    minimaxDataDir: minimaxProfile, sandboxLauncher: wrapper,
  };
  const subscriptionRunners = {
    "minimax-native": { ...native, offpeakVerifiedThrough: friday },
    "minimax-unverified": native,
    "mimo-claude": { kind: "claude", executable: runner, provider: "mimo-token-plan", model: "mimo-v2.6-flash" },
  };
  writeJson("config.json", { defaultRunner: "mimo-claude", runners: subscriptionRunners });
  writeJson(`${friday}.json`, [
    { ...task("mimo-code"), codingTask: true },
    task("mimo-office"),
    { ...task("minimax-native"), runner: "minimax-native" },
    { ...task("minimax-unverified"), runner: "minimax-unverified" },
  ]);
  const beforeEight = `${friday}T07:39:00+08:00`;
  assert.deepEqual(status(beforeEight).map((entry: { status: string }) => entry.status), [
    "ready", "blocked-mimo-coding-only", "ready", "blocked-minimax-offpeak-unverified",
  ]);
  assert.equal(status(`${friday}T07:39:01+08:00`)[0].status, "no-window-before-deadline");
  assert.equal(status(`${friday}T09:00:00+08:00`)[2].earliestStart, `${friday}T23:00:00.000+08:00`);
  const invalidSubscription = call(["status", root], beforeEight, { ...keyEnv, MIMO_TOKEN_PLAN_API_KEY: "sk-payg" });
  assert.equal(invalidSubscription.status, 0, invalidSubscription.stderr);
  assert.equal(JSON.parse(invalidSubscription.stdout).tasks[0].status, "blocked-invalid-subscription-key");
  const subscriptionRun = call(["run", root], beforeEight);
  assert.equal(subscriptionRun.status, 1, subscriptionRun.stderr);
  assert.deepEqual(JSON.parse(subscriptionRun.stdout).tasks.map((entry: { status: string }) => entry.status), [
    "finished", "blocked-mimo-coding-only", "finished", "blocked-minimax-offpeak-unverified",
  ]);
  const subscriptionHistory = readFileSync(launches, "utf8").trim().split("\n").map((line) => JSON.parse(line)).slice(11);
  assert.deepEqual(subscriptionHistory.map((entry) => entry.prompt), ["mimo-code", "minimax-native"]);
  const [mimo, miniNative] = subscriptionHistory;
  assert.equal(miniNative.minimaxProfile, minimaxProfile);
  assert(miniNative.isolated && miniNative.args.includes("minimax/MiniMax-M4") && !miniNative.args.includes("--config"));
  assert(!miniNative.minimaxPaygKey && !miniNative.mimoKey && !miniNative.deepseek && !miniNative.glm);
  assert(mimo.claudeMimo && !mimo.mimoKey && !mimo.deepseek && !mimo.glm);
  assert.equal(mimo.anthropicBase, "https://token-plan-cn.xiaomimimo.com/anthropic");

  writeJson(`${saturday}.json`, []);
  writeJson("tomorrow.json", [
    { ...task("tomorrow-mimo"), codingTask: true },
    { ...task("expired-minimax"), runner: "minimax-native" },
  ]);
  const planned = call(["enqueue", root, path.join(root, "tomorrow.json"), "--date", saturday], overnight);
  assert.equal(planned.status, 0, planned.stderr);
  assert.equal(JSON.parse(planned.stdout).date, saturday);
  assert.equal(status(overnight).some((entry: { id: string }) => entry.id === "tomorrow-mimo"), false);
  assert.deepEqual(status(`${saturday}T00:00:00+08:00`).map((entry: { status: string }) => entry.status), [
    "ready", "blocked-minimax-offpeak-unverified",
  ]);
  console.log("Verified plan rules, overnight boundaries, queue dates, subscription routing, legacy settings and CLI adapters with local fake runners.");
} finally {
  rmSync(root, { recursive: true, force: true });
}
