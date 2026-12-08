# 峰谷计费规则

2026-12-04 核对，时间均为北京时间。运行 `worker.ts rates --at <含时区的 ISO 时间>` 可在没有队列配置或密钥时查看指定日期的窗口。输出按自然日展示，跨午夜的优惠分成两段。预览使用厂商时段，实际队列在进入峰段前保留一分钟，并受任务截止时间和最大时长约束。DeepSeek 法定节假日在队列配置中生效。

## 模型订阅

| 产品 | 低谷时段 | 适用范围与扣量 | Skill 支持 |
| --- | --- | --- | --- |
| 智谱 GLM Coding Plan | 周一至周五 14:00–18:00 之外，周末全天 | 模型按基础积分的 **0.5 倍**抵扣。周一至周五的法定节假日仍按星期计算。MCP 工具按各自口径计量。[套餐概览](https://docs.bigmodel.cn/cn/coding-plan/overview) | `glm-coding-plan` |
| MiniMax M Plan、Token Plan | 每天 **23:00–次日 09:00** | MiniMax Code 中，当前订阅支持的语言模型自动按 **0.5 倍**扣订阅 Token。积分包另计，活动结束时间另行公告。[闲时活动](https://platform.minimax.cn/docs/m-plan/off-peak-offer.md) | `minimax-code-plan`，需要核实账户通过 `mcode exec` 执行时享受优惠 |
| 小米 MiMo Token Plan 个人版、团队版 | 每天 **00:00–08:00** | **0.8 倍** Credits。套餐限编程工具的编程用途。[用量与额度](https://mimo.mi.com/docs/zh-CN/quick-start/faq/token-plan/Usage%26Quota) [个人版使用范围](https://mimo.mi.com/docs/tokenplan/subscription) [团队版](https://mimo.mi.com/docs/zh-CN/tokenplan/Token%20Plan/team) | `mimo-token-plan`，Claude Code 中国集群 |
| 阿里云百炼 Token Plan 个人版 | 每天 **22:00–次日 08:00** | `qwen3.8-max`、`qwen3.8-flash` 按 **0.4 倍**扣 Credits。下方四款 DeepSeek 模型按 **0.5 倍**扣 Credits。限时规则。[个人版订阅与权益](https://docs.bailian.console.aliyun.com/zh/model-studio/token-plan-personal-overview) | `bailian-token-plan-personal`，预览后在支持的工具中交互运行 |
| 阿里云百炼 Token Plan 团队版 | 每天 **22:00–次日 08:00** | 下方四款 DeepSeek 模型按 **0.5 倍**扣 Credits。限时规则。[团队版订阅与权益](https://docs.bailian.console.aliyun.com/zh/model-studio/token-plan-team-overview) | `bailian-token-plan-team`，预览后在支持的工具中交互运行 |
| 百度千帆 Token Plan 个人版 | 活动公布每天 **22:00–次日 08:00** | DeepSeek-V4.1-Flash、DeepSeek-V4-Pro-0813、GLM-5.3 **2 折**。使用前在控制台确认活动、额度口径和模型资格。[普惠专场](https://cloud.baidu.com/product/ai_benefit.html) | `qianfan-token-plan-personal`，预览 |
| 百度千帆 Token Plan 企业版 | 活动公布每天 **21:00–次日 08:00** | 夜享加赠活动宣传套餐积分消耗 **2 折起**，展示 GLM-5.2、DeepSeek-V4-Flash-0731 和 DeepSeek-V4-Pro 等模型。准确可用型号和抵扣倍率以账户夜享权益为准。[企业版及夜享活动](https://cloud.baidu.com/product/qianfan_home/token_plan.html) | `qianfan-token-plan-enterprise`，预览 |

- 百炼两版的 DeepSeek 优惠模型为 `deepseek-v4-pro-0813`、`deepseek-v4-flash-0731`、`deepseek-v4.1-flash`、`deepseek-v4.1-flash-1017`。百炼 Token Plan 使用规范要求交互式使用，旧 Coding Plan 还有独立端点和调用额度。 [Token Plan 使用规范](https://docs.bailian.console.aliyun.com/zh/model-studio/token-plan-permissions-and-usage) [Coding Plan 常见问题](https://docs.bailian.console.aliyun.com/zh/model-studio/coding-plan-faq)
- 智谱另有 2026 年 11 月 24 日至 12 月 24 日的 GLM-5.3-Flash 全时段系数活动。排程使用常规峰谷窗口，叠加后的实际积分看账单。[套餐概览](https://docs.bigmodel.cn/cn/coding-plan/overview)
- 千帆个人版与企业版窗口分别维护。活动页面与产品通用说明可能更新不同步，使用前以账户显示为准。千帆的订阅专属 Key 与通用 API Key 各自计费。[千帆平台](https://cloud.baidu.com/product/qianfan.html)

## 按量 API

| 产品 | 低谷时段和计费口径 | Skill 支持 |
| --- | --- | --- |
| DeepSeek 官方 API | 周一至周五 09:00–12:00、14:00–18:00 为峰段，周末和中国法定节假日全天低谷。低谷模型 Token 单价为峰段的 **0.5 倍**。[官方价格](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/) | `deepseek-api` |
| 阿里云百炼按量 API | 每天 **22:00–次日 08:00**。仅适用于地区价目表列有忙闲两档的模型，倍率查对应价格行。[模型价格](https://help.aliyun.com/zh/model-studio/model-pricing) | `bailian-model-api`，预览 |
| 百度千帆按量 API | 部分在线推理模型每天 **22:00–次日 08:00** 有闲时价，适用模型与单价以千帆控制台模型卡为准。[模型服务](https://cloud.baidu.com/product/qianfan.html) | `qianfan-model-api`，预览 |
| 腾讯云 TokenHub | 适用的 DeepSeek 路线周一至周五 09:00–12:00、14:00–18:00 为峰段，周末全天低谷。原厂直供 V4.1-Flash-1017 的广州公开报价为峰段的 **0.5 倍**。不同部署按各自价目表和公告计费。[分时公告](https://cloud.tencent.com/announce/detail/2449) [产品价格](https://cloud.tencent.com/product/tokenhub) | `tencent-tokenhub-api`，预览 |
| 火山方舟按量 API | `deepseek-v4.1-flash` 周一至周五 09:00–12:00、14:00–18:00 为峰段，其余低谷。以平台记录的请求完成时间判断时段。[模型价格](https://docs.volcengine.com/docs/ark/model-pricing?lang=zh) | `volcengine-ark-api`，预览 |

如果同一个模型可以通过多个平台调用，以实际端点和凭据对应的规则排程。首购价、滚动配额、动态限流、全时段促销和 Batch 折扣需要分别按产品说明计算。预览线路目前只提供时段和费率查询。
