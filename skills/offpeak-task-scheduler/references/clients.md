# 客户端与执行器

## 安装同一份 Skill

把整个 `offpeak-task-scheduler/` 目录放入项目对应的技能目录。目录内应直接包含 `SKILL.md`、`scripts/` 和 `references/`。可在系统和客户端支持的位置使用指向同一源码的目录链接。

| 客户端 | 项目内放置位置 | 可由队列启动的 CLI 和计费产品 |
| --- | --- | --- |
| DeepSeek Harness | `.agents/skills/` | `dsh` → DeepSeek API。[技能发现](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/subsystems/skills.md) |
| MiniMax Code | `.agents/skills/` | `mcode` → DeepSeek API 或已核验的 MiniMax Code 订阅。需要隔离启动器。[技能目录](https://github.com/MiniMax-AI/mcode-stack) |
| pi | `.agents/skills/` | `pi` → DeepSeek API、智谱 GLM Coding Plan。[技能目录](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/skills.md) |
| Antigravity | `.agents/skills/` | 通过 Skill 提交、查看同一队列，再交给表中的任一执行器。Google 自有模型或企业网关使用其实际计费合同，本队列没有内置对应费率。[技能目录](https://antigravity.google/docs/ide/skills) [企业接入](https://antigravity.google/docs/enterprise) |
| Codex | `.agents/skills/` | `codex` → DeepSeek API、智谱 GLM Coding Plan。[技能目录](https://developers.openai.com/codex/skills) |
| Claude Code | `.claude/skills/` | `claude` → DeepSeek API、智谱 GLM Coding Plan、小米 MiMo Token Plan（编程任务）。[技能目录](https://code.claude.com/docs/en/skills) |
| Grok Build（原 Cursor） | `.agents/skills/` | `grok` → DeepSeek API。执行器使用支持 BYOK 的 Grok Build CLI。[技能目录](https://docs.grok.com/build/agents-window/skills) [CLI](https://docs.grok.com/build/overview) |

在对应客户端点名 `offpeak-task-scheduler`，说明共享队列路径、任务和希望使用的执行器。Antigravity 可以例如提交「把本项目的变更汇总按今天 22:00 截止入队，指定 Claude Code 执行」。入队命令写计划便返回，当天的实际执行由同一个 worker 和主机定时器负责。

## 新增执行器配置

把所需条目加到队列配置的 `runners`。每个 `executable` 都填本机 CLI 可执行文件的绝对路径。`defaultRunner` 可选任意已配置的条目名称，任务也可以明确指定 `runner`。

```json
{
  "claude-glm": {
    "kind": "claude",
    "executable": "/absolute/path/to/claude",
    "provider": "glm-coding-plan",
    "model": "glm-5.4"
  },
  "mcode-deepseek": {
    "kind": "minimax-code",
    "executable": "/absolute/path/to/mcode",
    "provider": "deepseek-api",
    "model": "deepseek-flash",
    "sandboxLauncher": "/absolute/path/to/task-sandbox"
  },
  "mcode-minimax": {
    "kind": "minimax-code",
    "executable": "/absolute/path/to/mcode",
    "provider": "minimax-code-plan",
    "model": "MiniMax-M4",
    "minimaxDataDir": "/absolute/path/to/dedicated-minimax-profile",
    "sandboxLauncher": "/absolute/path/to/task-sandbox"
  },
  "claude-mimo": {
    "kind": "claude",
    "executable": "/absolute/path/to/claude",
    "provider": "mimo-token-plan",
    "model": "mimo-v2.6-flash"
  },
  "grok-deepseek": {
    "kind": "grok-build",
    "executable": "/absolute/path/to/grok",
    "provider": "deepseek-api",
    "model": "deepseek-flash"
  }
}
```

- **Claude Code** 使用 `--bare --print`，由 worker 设定 Messages 端点和主模型，并通过环境传递认证。只读任务开放 `Read`、`Glob`、`Grep`。配置隔离启动器后，写入任务额外开放 `Edit`、`Write`。[Claude Code CLI](https://code.claude.com/docs/en/cli-reference) [DeepSeek 接入](https://api-docs.deepseek.com/quick_start/agent_integrations/claude_code/) [智谱接入](https://docs.bigmodel.cn/cn/coding-plan/tool/claude)
- **小米 MiMo Token Plan** 固定 Claude Code 的中国区订阅端点，运行环境使用 `MIMO_TOKEN_PLAN_API_KEY`，个人版填写 `tp-` 开头的 Key，团队版填写 `ttp-` 开头的 Key。只给确认属于编程场景的任务设置 `codingTask: true`。模型以对应套餐可用列表为准。[小米官方接入](https://mimo.mi.com/docs/zh-CN/tokenplan/integration/claudecode)
- **MiniMax Code 接 DeepSeek** 使用 `mcode exec` 和 DeepSeek 自定义提供方。worker 在私有临时目录生成 `0600` 配置，正常结算或超时时清除。主机突然中断可能遗留 `offpeak-minimax-*` 目录，确认进程退出后处置。[自定义提供方](https://github.com/MiniMax-AI/minimax-code/blob/main/docs/examples.md)
- **MiniMax Code 自家订阅** 使用 `MINIMAX_DATA_DIR` 指向专用目录，在该目录登录对应订阅账户，使用官方 `minimax/<模型 ID>`。专用目录只配置订阅登录，需要由隔离启动器限制工作区访问。首次启用时，在优惠窗口用同一账户、目录和模型手动执行一条已授权的小任务，对照订阅后台确认 `mcode exec` 的抵扣。确认后填 `offpeakVerifiedThrough` 为优惠已核实有效的最后一个北京时间日期。官方尚未给出活动结束日时，填写已核验当天。未填日期或超出日期时，`status` 会报告 `blocked-minimax-offpeak-unverified`。启用后可按公告和订阅账单复核，再更新日期。[官方活动](https://platform.minimax.cn/docs/m-plan/off-peak-offer.md) [账号与数据目录](https://github.com/MiniMax-AI/minimax-code/blob/main/docs/installation.md#accounts-and-data) [Headless 参数](https://github.com/MiniMax-AI/minimax-code/tree/main/packages/code-sdk)
- **Grok Build** 使用独立 `GROK_HOME` 的 BYOK 模型配置、`--prompt-file` 和原生文件沙箱。只读和写入模式均采用文件工具白名单。需要支持 `--prompt-file`、`--tools`、本地模型配置和 `--sandbox` 的 `grok` CLI。[Headless 参数](https://github.com/xai-org/grok-build/blob/main/crates/codegen/xai-grok-pager/docs/user-guide/14-headless-mode.md) [BYOK 配置](https://docs.grok.com/build/settings/reference) [沙箱](https://docs.grok.com/build/features/sandbox)

## 隔离启动器

MiniMax Code 的 headless 权限策略没有和队列相同的文件写入边界，所有 MiniMax Code 任务均需 `sandboxLauncher`。pi 和 Claude Code 只在任务要求 `workspace-write` 时需要它。启动器在任务工作目录收到待执行的 CLI 路径和参数，按环境变量 `OFFPEAK_TASK_SANDBOX` 实施只读或工作区写入策略。允许 CLI 使用自己这次运行的 `OFFPEAK_RUN_STATE`，MiniMax Code 还需读写临时或专用的 `MINIMAX_DATA_DIR`。保留 stdin、stdout、stderr 和退出码，把子进程留在原进程组内。外部隔离策略由启动器部署者核实。
