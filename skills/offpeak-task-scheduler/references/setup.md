# 计费与运行配置

## 计费口径

先查[套餐、按量 API 和官方来源](rates.md)。DeepSeek 的工作日节假日可写入 `deepseekHolidays`。缺少核实的节假日日历时，脚本按星期计算。厂商调整后，更新 `scripts/worker.ts` 的规则再恢复相应线路。

## 配置和当天计划

按[各客户端安装路径](clients.md)放入或链接完整 Skill 目录。每个客户端使用同一个队列路径，让发起任务的工具和执行工具各自选择。

worker 适用于 macOS、Linux、Node.js 22.6+。所选 CLI 须单独安装，并满足自己的运行时要求。建一个用户私有的队列目录，放在任务工作区之外，在队列目录保存 `config.json`。只需定义实际要用的执行器。`executable` 使用可信 CLI 的绝对路径，避免指向 shell alias 或函数。

```json
{
  "defaultRunner": "codex-deepseek",
  "runners": {
    "codex-deepseek": {
      "kind": "codex",
      "executable": "/absolute/path/to/codex",
      "provider": "deepseek-api",
      "model": "deepseek-flash"
    },
    "pi-glm": {
      "kind": "pi",
      "executable": "/absolute/path/to/pi",
      "provider": "glm-coding-plan",
      "model": "glm-5.4"
    },
    "dsh-deepseek": {
      "kind": "dsh",
      "executable": "/absolute/path/to/dsh",
      "provider": "deepseek-api",
      "model": "deepseek-flash"
    }
  },
  "deepseekHolidays": []
}
```

- `runners` 的键由队列配置者命名，每个键固定一个工具、计费产品和模型。一个工具可有多个执行器配置。原有顶层 `codexPath`、`provider`、`model` 和 `modelCatalog` 仍可直接使用，解析为默认 `codex`。
- DeepSeek 使用 `DEEPSEEK_API_KEY`，智谱使用 `GLM_CODING_PLAN_API_KEY`。由现有凭据设施注入运行环境。密钥无需出现在计划、参数、调度配置或版本库。调度器的 `PATH` 须包含 CLI 需要的运行环境。
- **Codex** 支持两种计费产品，使用 `codex exec --ignore-user-config` 与固定的 Responses 端点，可配置只读或工作区写入。若需官方模型目录，给对应的 Codex 执行器设置 `modelCatalog` 绝对路径。见 [DeepSeek 接入 Codex](https://api-docs.deepseek.com/zh-cn/quick_start/agent_integrations/codex/) 和 [智谱接入 Codex](https://docs.bigmodel.cn/cn/coding-plan/tool/codex)。
- **pi** 支持两种计费产品，使用 `--print`、`--agent-dir` 和 `--no-mcp`，为每次运行生成独立模型配置并固定 Chat Completions 端点。默认开放读文件、搜索和列目录。编辑文件需配置[隔离启动器](clients.md)。见 [pi 命令行](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/cli.md)和 [pi 模型配置](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/models.md)。
- **DSH** 使用官方 `dsh --profile headless` 和 DeepSeek API，可配置只读或工作区写入。每次运行使用独立的 DSH 数据目录，固定官方 Messages 端点和模型，关闭额外的会话日志上传。要求 CLI 支持 `--patch` 和 `--permission-mode`。见 [DSH Headless 指南](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/bundle/headless/README.md)。
- **MiniMax Code、Claude Code、Grok Build 与 Antigravity** 的线路和配置见[客户端与执行器](clients.md)。MiMo Token Plan 通过 Claude Code 接入，MiniMax 自家订阅通过登录的 MiniMax Code 接入。

把新任务写入单独的 JSON 文件，再用 `enqueue` 追加到今天或指定未来日期。worker 原子更新队列的 `YYYY-MM-DD.json`，并拒绝重复 ID。日期和截止时间均按北京时间，执行器每天读取当天文件。每项任务需要在队列日期内完成。跨午夜的优惠窗口可用两个日期查询，按交付截止时间选定排程日期。已经尝试过的任务保留原 ID 和执行记录。

```json
[
  {
    "id": "change-summary",
    "cwd": "/absolute/path/to/project",
    "runner": "pi-glm",
    "deadline": "22:00",
    "maxMinutes": 20,
    "prompt": "读取今天提交的代码变更，按模块归纳已完成项和待验证项。将汇总放入最终回复，每条列出可核对的文件路径。"
  }
]
```

省略 `runner` 时使用 `defaultRunner`。`maxMinutes` 是执行上限，只有该执行器的窗口和任务截止时间能容纳完整上限才会启动。省略 `deadline` 时以队列日期结束为限。默认 `read-only`，要编辑代码或产出文件时，给任务明确设置 `sandbox` 为 `workspace-write` 并在 `prompt` 指定授权范围和验收。MiMo 套餐任务还要设置 `codingTask: true`，仅用于确认过的编程任务。同步时以原任务的稳定 ID 生成队列 ID，并原子替换计划文件，避免重复排队或读到半份计划。

## 查看与启用

将下面的路径替换成实际绝对路径。`status` 仅读取，`--at` 可模拟计划日期和时间，`run` 使用主机的实际时间。

```bash
node --experimental-strip-types /absolute/skill/scripts/worker.ts rates --at 2026-12-05T00:00:00+08:00
node --experimental-strip-types /absolute/skill/scripts/worker.ts status /absolute/queue
node --experimental-strip-types /absolute/skill/scripts/worker.ts status /absolute/queue --at 2026-12-04T17:30:00+08:00
node --experimental-strip-types /absolute/skill/scripts/worker.ts enqueue /absolute/queue /absolute/new-tasks.json
node --experimental-strip-types /absolute/skill/scripts/worker.ts enqueue /absolute/queue /absolute/new-tasks.json --date YYYY-MM-DD
node --experimental-strip-types /absolute/skill/scripts/worker.ts run /absolute/queue
```

用户启用后，在机器上配置一个周期触发器。macOS 使用 LaunchAgent 的 `ProgramArguments` 传入上述 `run` 命令各参数以及 Node 的绝对路径，`StartInterval` 可设 `300` 秒。Linux 可用现有 cron 或 systemd 用户定时器，每五分钟启动同一命令。使用已获授权的执行账户和凭据加载方式。复用已有触发器并回读下次执行条件。主机须运行且可达厂商，休眠或离线错过的窗口由下次启动重新判断。高峰时唤醒 worker 只会检查队列，应按各任务实际计费产品判断能否启动所选 CLI。

每个队列一次执行一个任务。脚本在峰段前一分钟关闭窗口，并按每项的时长上限终止 CLI 进程组。进程中断无法撤回已提交给厂商的请求，量价以厂商账单为准。智谱时段规则只计算 Coding Plan 模型积分。Codex 的独立网页搜索关闭。

`status` 为每项显示实际执行器、计费产品、模型和运行条件。`runs/<日期>/<任务 ID>/` 下存有 `started.json`、诊断日志 `stderr.log`、回复 `result.md`（若产生）和 `receipt.json`。`finished` 表示 CLI 正常结束并写出回复，验收以回复及实际产物为准。`failed`、`timed-out`、`interrupted`、`unresolved` 留待核对，脚本不会自动重跑。同日要重做时先核对上次产物和副作用，再用新 ID 把修正任务写入计划。

`worker.lock` 避免同一队列重叠执行。若主机或脚本崩溃后留下锁，先确认锁内记录的 worker 和所启动的 CLI 均已退出，再移走旧锁。保留已有任务记录。暂停时停用系统触发器，查看当前运行的任务后按需要等待或终止。

## 扩展到其他 CLI

新增 CLI 时在 `worker.ts` 增加执行器类型、计费产品兼容检查和命令构造。执行入口应一次读取一个 stdin 任务，明确指定厂商、模型及工具权限，并用退出码和输出文件交回结果。共享的计费窗口、任务 ID、截止时间、锁、超时和回执继续由 worker 管理。接入前核实套餐允许该 CLI，并用模拟端点检查实际选择的路由。
