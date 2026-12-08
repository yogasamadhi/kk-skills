# 本地开发插件

需要 Figma 桌面版、目标文件的编辑权限和 Node.js 22.6+。通过 Figma 设计稿的链接打开目标文档，在桌面客户端核对文件 URL 的 key，仅凭文件标题无法区分同名文件。本地插件通常无法读取文件 key，编辑前要同时核对应用中的链接和设计节点定位。

## 建立项目配置

配置放在 `~/.config/kk-skills/figma/targets/<project>.json`，按实际文件链接、页面 ID 和稳定画板填写。项目仓库如果已有另一处目标配置，可直接传入其路径。首次可只填 `url` 和 `page.id` 运行只读检查，得到实际图层 ID 后再补齐定位信息。链接查询里的 `1-23` 在插件 API 中写作 `1:23`。

```json
{
  "url": "https://www.figma.com/design/AbCdEfGhIjKlMnOpQrStUv/Example",
  "label": "示例项目",
  "page": { "id": "0:1", "name": "设计" },
  "anchors": [{ "id": "1:23", "type": "FRAME", "name": "项目总览" }],
  "inspectIds": ["1:23"],
  "previewIds": ["1:23"]
}
```

普通迭代至少保留一个稳定的定位节点。需要更精确时指定多个。节点被明确重命名后，用验证所得名称更新本机配置。新建设计需要先由用户明确提出，在目标配置中使用 `"blank": true`、空的 `anchors` 和新草稿的实际链接，插件执行前会验证目标页面无图层。创建后将配置切换为已有设计稿，记录新画板 ID。

## 检查和执行

1. 在终端启动助手，保留进程等待本机回执。每次运行生成一个独立的回执目录。默认插件清单按文件 key 保存在 `~/.local/share/kk-skills/figma/plugins/`，相同目标后续继续用同一清单和插件 ID。
2. 首次在 Figma Design 编辑器使用 Quick Actions（macOS 为 `⌘K`）查找 **Import plugin from manifest**，选中助手输出的 `manifest.json`。选不了文件时，用 macOS 文件选择器的「前往文件夹」转到清单所在目录，再选择文件。之后启动 **KK Skills · Figma 本地设计**。设置了 `label` 时，插件名称中也会显示该项目名。同一目标后续从 **Plugins → Development** 或 Quick Actions 运行当前本地插件。如果同名插件有多个，在 Development 管理界面按清单所在目录确认目标。若编辑任务修改本地脚本后出现自动运行，先取回执并确认结果，再决定是否需要手动启动。
3. 只读模式返回页面结构及变量，`inspectIds` 可展开指定节点的三层子树。编辑模式回传受影响节点和脚本的核对结果。用 `previewIds` 或脚本的 `preview(id)` 只导出需要检查的画板。用本机图像查看器查看 PNG。回执缺失或报告错误时，先确认当前设计内容，尤其是编辑脚本可能已经写入的情况。助手超时后会结束本机监听。每个编辑任务只接受一次启动，旧插件脚本在没有匹配的本机任务时不会写入画布。

```bash
node --experimental-strip-types <skill-dir>/scripts/run-local.ts <target.json> inspect
node --experimental-strip-types <skill-dir>/scripts/run-local.ts <target.json> edit <job.js>
```

Pi 等没有桌面控制工具的终端客户端可以先在后台启动本地助手，将标准输出和错误输出重定向到临时日志，再读取其中的 `ready` 回执。向用户提供目标文件链接、插件名称和首轮导入所需的 `manifest` 路径，请用户在 Figma 桌面端核对目标并运行插件。用户启动后，读取 `ready` 回执中 `report` 指向的文件和同目录预览图。默认监听时间为 5 分钟，可用 `KK_FIGMA_LOCAL_TIMEOUT_MS` 给手动操作留出时间。超时后按回执缺失处理。

编辑脚本是本机编写、审阅后由插件执行的 JavaScript 函数表达式。脚本有 Figma 声明的 `figma` 和三个任务参数：

- `page` 是已切换的目标页面。
- `byId(id, {name, type})` 在指定页面内校验节点和可选名称、类型。动手之前完成全部查找和必要的字体加载，不以相似名称猜测目标。需要访问其他页面时，使用明确确认过的目标页和对应的任务。
- `preview(id)` 把受影响的画板加入 PNG 导出列表。脚本返回 `{changedIds, checks}`。如果删除属于本次请求的节点，报告仍存在的父容器 ID，并在 `checks` 里核对删除结果。

```js
async ({ byId, preview }) => {
  const title = await byId("1:45", { type: "TEXT", name: "主要标题" });
  const screen = await byId("1:23", { type: "FRAME", name: "项目总览" });
  const font = title.fontName;
  if (font === figma.mixed) throw new Error("标题包含多种字体，先检查每段字体和样式。");
  await figma.loadFontAsync(font);
  title.characters = "新的标题";
  preview(screen.id);
  return { changedIds: [title.id], checks: { title: title.characters } };
}
```

已有原型用 `setReactionsAsync` 只修改请求涉及的连接。尽量重用现有变量、组件实例和文字样式。需要查 API 属性时参考 [Figma Plugin API](https://developers.figma.com/docs/plugins/) 和 [开发插件快速入门](https://developers.figma.com/docs/plugins/plugin-quickstart-guide/)。

回执和 PNG 通过短期本机监听传输，默认端口为 39764。若该端口已被占用，可为此次任务设置 `KK_FIGMA_LOCAL_PORT`。如果变更了已导入插件的网络配置，重新导入生成的清单。可用 `KK_FIGMA_LOCAL_HOME` 和 `KK_FIGMA_LOCAL_TIMEOUT_MS` 指定本机输出位置和等待时长。
