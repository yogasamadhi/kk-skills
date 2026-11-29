---
name: figma-local-design
description: "Create and iterate editable Figma Design documents with a local development plugin in the Figma desktop app. Use when the user requests desktop Figma, local Figma automation, or updates to an existing design wired to this workflow. Supports any product or project. Uses Computer Use only to open the authorized document, import the manifest and launch the plugin. Does not use remote Figma MCP."
---

# Figma 本地设计

通过本地开发插件运行 Figma Plugin API。让插件创建或修改原生图层、组件、变量和原型，并通过本机回传验证结果。

1. **定位目标文件。** 使用用户给出的文件链接或项目已有的本机配置。用户未提供链接时，先查找 `~/.config/kk-skills/figma/targets/` 中匹配的配置。迭代时沿用现有文件和画板，保留节点 ID、组件实例、原型连线和无关内容。用户明确要求新稿时，才打开新的空白 Design 草稿。确认当前 Figma 桌面账号有目标文件的编辑权限。发现账号或目标不符时停在当前稿，确认正确目标后再执行。
2. **先读再改。** 用本地插件检查当前图层树、节点 ID、组件、字体、变量绑定和已有原型。以实际设计和项目源码中的约定决定修改范围。修改脚本先解析并校验所有目标节点，再更新请求涉及的属性。新增内容嵌入对应画板。不要用整页位图替代可编辑结构。
3. **经桌面端执行。** 用 [本地运行说明](references/local-run.md) 准备插件和本次任务。Computer Use 仅用于打开并确认目标文件、首轮导入插件清单和启动插件。重复迭代时从桌面端运行同一个本地插件。画布的读取、写入、截图导出和核对均由插件完成。此流程使用 Figma Plugin API，无需远程 Figma MCP 或桌面 MCP。
4. **验证交付。** 检查本轮插件返回的文件定位、改动节点 ID 和结构检查，再查看由插件导出的本机 PNG。对未得到回执或中途失败的任务，先只读检查画布现状，避免盲目重跑。交付目标文件或画板链接，以及对验收有影响的限制。

项目配置和设计文件标识留在本机。任务完成后可关闭回执监听器。本地开发插件由桌面版 Figma 启动，设计文件仍按 Figma 的账号和草稿权限管理。
