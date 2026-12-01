# 自研 Skill

每个 Skill 目录都可以独立安装。点击名称可查看对应的使用说明和随包资源。

## 工程与创作 Skill

| Skill | 用途 |
| --- | --- |
| [skill-doctor](skill-doctor/) | 审计 Skill 的结构、引用、安全信号与可移植性 |
| [skill-evaluator](skill-evaluator/) | 校验触发与行为评测用例，并对运行结果执行断言 |
| [book-to-skill](book-to-skill/) | 输入书名，核实来源并提炼方法，生成和验证一本书对应的技能包 |
| [ts-change-verification](ts-change-verification/) | 为 TypeScript 变更计算受影响 workspace 和验证命令 |
| [dependency-incident-audit](dependency-incident-audit/) | 将依赖安全公告映射到仓库中的直接依赖与锁文件证据 |
| [ts-release-readiness](ts-release-readiness/) | 检查 TypeScript/npm 包的发布就绪状态 |
| [docs-code-sync](docs-code-sync/) | 发现环境变量、CLI 参数、导出符号与文档之间的漂移 |
| [runtime-compatibility-probe](runtime-compatibility-probe/) | 评估包在 Node、Bun、Deno、浏览器和 Edge 中的兼容风险 |
| [miniapp-release-audit](miniapp-release-audit/) | 审查微信小程序、Taro 与 uni-app 的发布前风险 |
| [architecture-implementation-audit](architecture-implementation-audit/) | 将架构、ADR 与协议声明映射到实现、配置和测试证据 |
| [vendor-submodule-guardian](vendor-submodule-guardian/) | 检查 submodule 路径、gitlink、固定提交和 vendor 工作树状态 |
| [migration-parity-keeper](migration-parity-keeper/) | 审计旧系统到新系统的功能对等与切换准备度 |
| [agent-runtime-diagnostics](agent-runtime-diagnostics/) | 沿进程、认证、模型、推理、状态和 UI 链路诊断 Agent 可用性 |
| [desktop-release-matrix](desktop-release-matrix/) | 按平台和架构验证桌面安装包、校验和与冒烟证据 |
| [evidence-based-technical-decision](evidence-based-technical-decision/) | 使用项目约束、权重、官方证据与可逆性比较技术方案 |
| [product-engineering-loop](product-engineering-loop/) | 闭环执行产品诊断、实现、行为与视觉验证 |
| [supertools-project-lifecycle](supertools-project-lifecycle/) | 按目标项目的工具与渠道完成建项、验收、发布及恢复，支持用台账追踪多阶段交付 |
| [video-production](video-production/) | 用 Remotion 或 Blender 制作视频，含 Blender、MOSS-TTS 和 Stable Audio 的本机 AI 漫剧工作流 |
| [figma-local-design](figma-local-design/) | 通过 Figma 桌面端的本地插件创建和迭代可编辑设计稿，支持项目级目标绑定和本机视觉验证 |

## 书籍转 Skill

在本项目发送书名即可开始制作，也可显式调用 `$book-to-skill 《书名》`。下表收录已制作的书籍技能。

使用已有技能时直接提问题即可。例如“这笔订单要先付供应商，接了还能发出工资吗？”会用到《街头生意经》的现金演算。项目技能目录是 `.agents/skills/`。用 pi 在项目根目录运行 `pi --skill .agents/skills` 可为本次会话加载该目录，也适用于非交互模式。要点名时，Codex 使用 `$the-knack`，pi 使用 `/skill:the-knack`。需要在其他项目使用的技能，可让其用户级安装指向同一个发行目录，避免同名副本更新不同步。

维护相近技能时可用[自动选用题库](../tooling/fixtures/book-routing-cases.json)复测。判定方法和两端的实际读取结果见[客户端实测记录](../tooling/fixtures/book-skill-review.md#codex-与-pi-自动选用实测)。

| Skill | 原书 | ISBN | 用途 |
| --- | --- | --- | --- |
| [money-dog-savings](money-dog-savings/) | 《小狗钱钱》 | `9787536563582` | 把孩子的零用钱愿望转成可计算的储蓄计划，用梦想储蓄罐和成功日记设计一周行动。 |
| [attention-and-time](attention-and-time/) | 《财富自由之路》 | `9787121320088` | 盘点注意力的去向，比较一次性工作的收益与可复用成果的成本，为下一周选择一项能力投资。 |
| [seven-habits-practice](seven-habits-practice/) | 《高效能人士的七个习惯》 | `9787515360430` | 将角色冲突、重要工作被打断或合作僵局映射到七个习惯，选择当周可观察的一项实践。 |
| [adler-task-separation](adler-task-separation/) | 《被讨厌的勇气》 | `9787111495482` | 用课题分离、横向关系和共同体感觉分析讨好与评价压力，把责任、选择及可提供的帮助说清楚。 |
| [structured-listening](structured-listening/) | 《沟通的方法》 | `9787513344708` | 根据职场对话中的情绪、事实和期待设计澄清问题、回应原话和可核对的下一步。 |
| [influence-principles](influence-principles/) | 《影响力》 | `9787559656438` | 识别说服请求中的七类影响力线索，核验依据并改写邀请，使对方能知情决定是否接受。 |
| [investigative-negotiation](investigative-negotiation/) | 《哈佛经典谈判术》 | `9787220119477` | 在多议题谈判中估算替代方案与保留条件，调查对方约束并设计能创造共同收益的交换方案。 |
| [negotiation-concessions](negotiation-concessions/) | 《优势谈判》 | `9787550702943` | 针对已进入报价阶段的谈判，演练开局报价、附条件的让步和收尾确认，识别对方常见招式。 |
| [intimate-relationships-analysis](intimate-relationships-analysis/) | 《亲密关系》 | `9787115630216` | 运用关系科学区分满意、依赖与承诺，分析具体互动的归因和沟通环节，形成可验证的解释。 |
| [solutions-focus-change](solutions-focus-change/) | 《焦点解决》 | `9787522938011` | 用于团队改进和组织变革，通过期望成果、刻度、有效例外与小步实验推进一个可观察的变化。 |
| [brief-coaching-conversation](brief-coaching-conversation/) | 《高效教练：焦点解决教练精要》 | `9787552618754` | 用于个人教练会谈，从本次约定、偏好未来和已发生的进展出发，引导当事人选出自己的下一步。 |
| [guiguzi-dialogue-reading](guiguzi-dialogue-reading/) | 《鬼谷子》 | `9787807616184` | 用于细读《鬼谷子》的捭阖与反应篇，解释开合、观察和验证的关系，并对照现代沟通情境。 |
| [mankiw-microeconomics](mankiw-microeconomics/) | 曼昆《经济学原理》英文第 11 版、中文第 10 版微观分册 | `9798214050348`、`9787301361238` | 分析供求和福利、国际贸易、公共政策、企业竞争、劳动及消费者选择 |
| [mankiw-macroeconomics](mankiw-macroeconomics/) | 曼昆《经济学原理》英文第 11 版、中文第 10 版宏观分册 | `9798214050348`、`9787301361221` | 分析总量指标、增长与失业、货币通胀、开放经济及宏观政策 |
| [the-knack](the-knack/) | 《街头生意经》 | `9787508618180` | 结合毛利、回款与产能判断订单，分析客户留存、扩张和销售激励 |
| [marketing-plan-design](marketing-plan-design/) | 《极简市场营销》 | `9787559646590` | 用市场洞察、细分与定位、营销组合和指标追踪，把产品推广需求整理为可验证的营销方案。 |
| [solution-selling-discovery](solution-selling-discovery/) | 《新解决方案销售》 | `9787121216145` | 用于企业客户发现访谈，从买方确认的问题追到原因、业务影响和所需能力，再商定验证步骤。 |
| [project-sales-review](project-sales-review/) | 《销售就是要搞定人》 | `9787538737905` | 用于工业品及项目型销售的拜访准备与失单复盘，核对客户角色、信任依据和下一次有效接触。 |
| [strategy-classics-reading](strategy-classics-reading/) | 《孙子兵法与三十六计》 | `9787806004432` | 用《孙子兵法》比较战略方向、胜算与代价，用《三十六计》选择推进目标的战术，明确下一步和改换方案的条件。 |
| [vrio-strategy-review](vrio-strategy-review/) | 《战略管理（原书第 5 版）》 | `9787111570189` | 用于检验企业资源和能力能否形成竞争优势，结合外部环境、竞争替代与组织实施比较战略选择。 |
| [minimalist-entrepreneur](minimalist-entrepreneur/) | 《小而美：持续盈利的经营法则》 | `9787521749885` | 用于资源有限的独立创业，从熟悉的社群发现重复问题，设计可收费的人工交付并检验能否持续盈利。 |
| [running-lean-experiment](running-lean-experiment/) | 《精益创业实战》 | `9787115625366` | 用于商业模式早期验证，把精益画布中的关键假设按风险排序，设计客户访谈或能产生行为证据的实验。 |
| [4s-problem-solving](4s-problem-solving/) | 《像高手一样解决问题》 | `9787572220418` | 用 4S 方法逐步定义问题、拆解和验证方案，再整理成可落地的决策建议 |
| [pmbok-project-tailoring](pmbok-project-tailoring/) | 《项目管理知识体系指南（PMBOK 指南）》 | `9787121528644` | 用于项目启动、阶段复核与变更讨论，根据价值目标、交付方式和七个绩效域裁剪管理安排。 |
| [management-functions](management-functions/) | 《管理学》 | `9787300300795` | 用于团队绩效偏差、管理案例与工作安排，结合计划、组织、领导、控制定位可改动的管理环节。 |
| [organizational-influence](organizational-influence/) | 《权力与影响力》 | `9787111748731` | 用于责任超过正式权限的跨部门任务，分析相互依赖、权力来源与关系基础，设计可信的协作请求。 |
| [positive-discipline-practice](positive-discipline-practice/) | 《正面管教》 | `9787550268517` | 用于家庭或班级中的反复冲突，结合和善而坚定的界限、鼓励与共同解决问题设计年龄相称的回应。 |
| [cognitive-lesson-design](cognitive-lesson-design/) | 《为什么学生不喜欢上学？》 | `9787534396533` | 用于检查课堂活动是否让学生思考目标概念，结合背景知识、工作记忆限制和迁移设计教学与反馈。 |
