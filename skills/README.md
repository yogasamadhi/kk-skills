# 自研 Skill

每个 Skill 目录都可以独立安装。点击名称可查看对应的使用说明和随包资源。

## 工程与创作 Skill

| Skill | 用途 |
| --- | --- |
| [skill-doctor](skill-doctor/) | 审计 Skill 的结构、引用、安全信号与可移植性 |
| [skill-evaluator](skill-evaluator/) | 校验触发与行为评测用例，并对运行结果执行断言 |
| [offpeak-task-scheduler](offpeak-task-scheduler/) | 从常用 Agent 提交同一份当天计划，由已配置的 CLI 在模型低谷窗口执行 |
| [book-reading-notes](book-reading-notes/) | 按原书章序撰写或修订读书笔记，为全书回顾和书籍转 Skill 保留方法、案例与出处 |
| [book-to-skill](book-to-skill/) | 输入书名制作独立技能包，也可指定已有包复审方法出处，用新问题检验实际作答 |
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

在已安装这些技能的项目里直接提问题即可。例如“这笔订单要先付供应商，接了还能发出工资吗？”会用到《街头生意经》的现金演算。用 pi 在使用项目根目录运行 `pi --skill .agents/skills` 可为本次会话加载该项目的技能。要点名时，Codex 使用 `$the-knack`，pi 使用 `/skill:the-knack`。

维护相近技能时可用[自动选用题库](../tooling/fixtures/book-routing-cases.json)复测。判定方法和两端的实际读取结果见[客户端实测记录](../tooling/fixtures/book-skill-review.md#codex-与-pi-自动选用实测)。

### 心灵

#### 财商与个人效能

| Skill | 原书 | ISBN | 用途 |
| --- | --- | --- | --- |
| [money-dog-savings](money-dog-savings/) | 《小狗钱钱》 | `9787521726473` | 和孩子把愿望分成可存的钱、可试的行动和可复查的日期，分开梦想储蓄与长期积累。 |
| [owner-capital-allocation](owner-capital-allocation/) | 芒格与巴菲特合订本 · 《穷查理宝典》《巴菲特致股东的信》 | `9787521730401`、`9787111592105` | 检查管理层激励与增量资本回报，估算股东盈余，比较留存、分红和回购对每股价值的影响。 |
| [attention-and-time](attention-and-time/) | 《财富自由之路》 | `9787121320088` | 盘点一周注意力，比较重复答疑和制作指南的工时，算出复用几次能省时间。 |
| [naval-leverage-and-freedom](naval-leverage-and-freedom/) | 《纳瓦尔宝典：财富与幸福指南》 | `9787521741124` | 比较作品买断与持续授权，辨明收益和责任，看能否少接活；也可梳理如何度过等待结果的空闲。 |
| [seven-habits-practice](seven-habits-practice/) | 《高效能人士的七个习惯（钻石版）》 | `9787515350622` | 按钻石版的角色周计划安排要事，遇到合作分歧时练习倾听并检验双方都能接受的第三种方案。 |
| [lynch-company-research](lynch-company-research/) | 《彼得·林奇的成功投资》（珍藏版） | `9787111302490` | 把热销等日常观察追到上市主体和利润贡献，按公司类型挑指标，写下能被下一份财报检验的研究判断。 |

#### 心理学与自助阅读

| Skill | 原书 | ISBN | 用途 |
| --- | --- | --- | --- |
| [solutions-focus-change](solutions-focus-change/) | 《焦点解决短程治疗：100个关键点与技巧》 | `9787122297280` | 为咨询初谈、复谈和学校转介练习下一问，依据来访者的希望、生活细节和应对经验调整会谈。 |

#### 哲学与自我认识

| Skill | 原书 | ISBN | 用途 |
| --- | --- | --- | --- |
| [critical-questioning](critical-questioning/) | 逻辑学合订本 · 《学会提问》《逻辑学导论》 | `9787111680925`、`9787300196923` | 还原理由与结论，用反例或真值表检验演绎推理，检查证据能支持多强的经验判断。 |

### 沟通

| Skill | 原书 | ISBN | 用途 |
| --- | --- | --- | --- |
| [structured-listening](structured-listening/) | 《沟通的方法》 | `9787513344708` | 根据职场对话中的情绪、事实和期待设计澄清问题、回应原话和可核对的下一步。 |
| [group-agreement-and-action](group-agreement-and-action/) | 社会心理学合订本 · 《社会心理学》《态度改变与社会影响》 | 上册待核、下册 `9787115170835` | 先还原每个人独立判断的依据，再检查赞成的做法能否在下一次真实机会中落实。 |
| [influence-principles](influence-principles/) | 《影响力》 | `9787559656438` | 识别说服请求中的七类影响力线索，核验依据并改写邀请，使对方能知情决定是否接受。 |
| [investigative-negotiation](investigative-negotiation/) | 《哈佛经典谈判术》 | `9787220119477` | 用备用合同或其他替代方案的净收益推算保留报价，调查对方约束并设计多议题交换方案。 |
| [negotiation-concessions](negotiation-concessions/) | 《优势谈判》 | `9787550702943` | 针对已进入报价阶段的谈判，演练开局报价、附条件的让步和收尾确认，识别对方常见招式。 |
| [intimate-relationships-analysis](intimate-relationships-analysis/) | 《亲密关系》 | `9787115630216` | 运用关系科学区分满意、依赖与承诺，分析具体互动的归因和沟通环节，形成可验证的解释。 |
| [guiguzi-dialogue-reading](guiguzi-dialogue-reading/) | 《鬼谷子（许富宏译注）》 | `9787101083149` | 按许富宏本定位捭阖、反应、揣、摩，辨清说与听的主语，用上下文和新证据检验两种读法。 |
| [project-sales-review](project-sales-review/) | 《销售就是要搞定人》 | `9787538737905` | 用于工业品及项目型销售的拜访准备与失单复盘，核对客户角色、信任依据和下一次有效接触。 |

### 市场

| Skill | 原书 | ISBN | 用途 |
| --- | --- | --- | --- |
| [mankiw-microeconomics](mankiw-microeconomics/) | 曼昆《经济学原理（第10版）：微观经济学分册》 | `9787301361238` | 按中文分册分析供求与税负、贸易、医疗保险、企业竞争、劳动市场及消费选择 |
| [corporate-capital-budgeting](corporate-capital-budgeting/) | 《公司理财（精要版·原书第12版）》 | `9787111641421` | 按增量税后现金流和项目资本成本算净现值，比较设备或项目投资，找出会改变决策的成本、价格或销量。 |
| [the-knack](the-knack/) | 《街头生意经》 | `9787508618180` | 结合毛利、回款与产能判断订单，分析客户留存、扩张和销售激励 |
| [cooperation-game-analysis](cooperation-game-analysis/) | 博弈论合订本 · 《博弈论与生活》《博弈与社会》 | `9787521726589`、`9787301218211` | 比较各方的最佳回应，计算同伴到场、未来交易或可执行的保证怎样改变合作选择。 |
| [marketing-plan-design](marketing-plan-design/) | 《极简市场营销》 | `9787559646590` | 选择客群和营销组合，按同批潜客核算跨月首购率和营销投入，判断是否扩大投放。 |
| [solution-selling-discovery](solution-selling-discovery/) | 《新解决方案销售》 | `9787121216145` | 用于企业客户发现访谈，从买方确认的问题追到原因、业务影响和所需能力，再商定验证步骤。 |
| [vrio-strategy-review](vrio-strategy-review/) | 《战略管理（原书第 5 版）》 | `9787111570189` | 用于检验企业资源和能力能否形成竞争优势，结合外部环境、竞争替代与组织实施比较战略选择。 |
| [strategy-classics-reading](strategy-classics-reading/) | 《孙子兵法·三十六计》 | `9787101113617` | 用中华书局合编本的篇名与计次比较业务方向、履约成本和试探动作，写出何时继续、换招或退出。 |
| [venture-fundraising-prep](venture-fundraising-prep/) | 《创业之初你不可不知的融资知识：寻找风险投资全揭秘》 | `9787111306924` | 判断是否适合风投，按里程碑倒算融资额和稀释，准备投资人摘要，比较不同退出情景下的条款分配。 |

### 产品

| Skill | 原书 | ISBN | 用途 |
| --- | --- | --- | --- |
| [minimalist-entrepreneur](minimalist-entrepreneur/) | 小而美合订本 · 《小而美：持续盈利的经营法则》《如何开一家小而美的店》 | `9787521749885`、`9787111694908` | 设计手工收费试单，核算签铺前的保本单量、客流和产能，定位从进店到回购的经营问题。 |
| [running-lean-experiment](running-lean-experiment/) | 《精益创业实战》 | `9787115625366` | 用于商业模式早期验证，把精益画布中的关键假设按风险排序，设计客户访谈或能产生行为证据的实验。 |
| [4s-problem-solving](4s-problem-solving/) | 《像高手一样解决问题》 | `9787572220418` | 用 4S 方法逐步定义问题、拆解和验证方案，再整理成可落地的决策建议 |
| [innovation-opportunity-discovery](innovation-opportunity-discovery/) | 《创新与企业家精神》 | `9787111602293` | 调查意外增长和流程里的手工补救，追踪谁使用结果，判断哪项改进值得试做。 |
| [user-motive-hypotheses](user-motive-hypotheses/) | 《进化心理学：心理的新科学》 | `9787100110532` | 从分享对象、回应和后续动作提出竞争解释，用访谈和一次只改一个条件的试用辨别需求。 |
| [behavioral-choice-analysis](behavioral-choice-analysis/) | 行为经济学合订本 · 《怪诞行为学：可预测的非理性》《“错误”的行为：行为经济学的形成》 | `9787508622187`、`9787508684512` | 用艾瑞里的相对比较和塞勒的参照价格解释套餐选择，检验心理账户、所有权和自愿承诺对实际行为的影响。 |

### 管理

| Skill | 原书 | ISBN | 用途 |
| --- | --- | --- | --- |
| [pmbok-project-tailoring](pmbok-project-tailoring/) | 《项目管理知识体系指南（PMBOK 指南）》 | `9787121528644` | 用于项目启动、阶段复核与变更讨论，根据价值目标、交付方式和七个绩效域裁剪管理安排。 |
| [organizational-influence](organizational-influence/) | 《权力与影响力》 | `9787111418146` | 区分同级、下属和上司掌握的资源与决定权，把协作请求交给能行动的人，为优先级冲突找到裁决人。 |
| [management-by-objectives](management-by-objectives/) | 《德鲁克管理思想精要》 | `9787111603672` | 将顾客成果落实到各岗位能改变的动作，安排负责人及时获得反馈并复核实际效果。 |

### 技术

| Skill | 原书 | ISBN | 用途 |
| --- | --- | --- | --- |
| [sample-inference](sample-inference/) | 《深入浅出统计学》 | `9787121338908` | 核对谁有机会入样，估计比例或均值的区间，解释假设检验和回归预测对实际决定的意义。 |

### 教育

| Skill | 原书 | ISBN | 用途 |
| --- | --- | --- | --- |
| [cognitive-lesson-design](cognitive-lesson-design/) | 《为什么学生不喜欢上学？》 | `9787534396533` | 检查学生在课堂上实际思考什么，用变式题测试迁移，根据解题过程区分概念误解与计算失误。 |
| [positive-discipline-practice](positive-discipline-practice/) | 《正面管教》 | `9787550268517` | 用于家庭或班级中的反复冲突，结合和善而坚定的界限、鼓励与共同解决问题设计年龄相称的回应。 |
