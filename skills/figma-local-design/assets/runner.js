const report = {
  runId: settings.runId,
  mode: settings.mode,
  fileName: figma.root.name,
  targetUrl: settings.url,
  status: "error",
};
const previews = [];
const previewErrors = [];
let uiOpened = false;
let claimRejected = false;

function describe(node) {
  const object = { id: node.id, type: node.type, name: node.name };
  if (node.type === "TEXT") {
    object.characters = node.characters;
    object.fontName = node.fontName === figma.mixed ? "mixed" : node.fontName;
  }
  if (node.type === "INSTANCE") object.componentProperties = node.componentProperties;
  if ("width" in node) Object.assign(object, { width: node.width, height: node.height });
  if ("boundVariables" in node) object.boundVariables = node.boundVariables;
  if ("reactions" in node && node.reactions.length) object.reactions = node.reactions;
  return object;
}

function tree(node, depth) {
  const object = describe(node);
  if ("children" in node && node.children.length) {
    object.childCount = node.children.length;
    if (depth > 0) object.children = node.children.slice(0, 40).map((child) => tree(child, depth - 1));
  }
  return object;
}

async function run() {
  if (figma.editorType !== "figma") throw new Error("请在 Figma Design 编辑器中运行本地插件");
  if (figma.fileKey && figma.fileKey !== settings.fileKey) throw new Error("当前 Figma 文件与目标链接不符");
  const page = await figma.getNodeByIdAsync(settings.page.id);
  if (page?.type !== "PAGE" || (settings.page.name && page.name !== settings.page.name)) {
    throw new Error("目标页面不存在或名称已变更");
  }
  if (page.id !== figma.currentPage.id) await figma.setCurrentPageAsync(page);

  async function byId(id, expected = {}) {
    const node = await figma.getNodeByIdAsync(id);
    let ancestor = node;
    while (ancestor && ancestor.type !== "PAGE") ancestor = ancestor.parent;
    if (!node || ancestor?.id !== page.id || node.type === "PAGE") throw new Error("目标页面中找不到节点 " + id);
    if (expected.name !== undefined && node.name !== expected.name) throw new Error("节点名称不符 " + id);
    if (expected.type !== undefined && node.type !== expected.type) throw new Error("节点类型不符 " + id);
    return node;
  }

  if (settings.blank && page.children.length) throw new Error("目标页面已有图层，空白草稿任务已停止");
  for (const anchor of settings.anchors) await byId(anchor.id, anchor);
  report.page = { id: page.id, name: page.name };
  const previewIds = new Set(settings.previewIds);
  if (settings.mode === "inspect") {
    report.layers = page.children.slice(0, 40).map((node) => tree(node, 1));
    report.details = await Promise.all(settings.inspectIds.map(async (id) => tree(await byId(id), 3)));
    report.variables = (await figma.variables.getLocalVariablesAsync()).map(({ id, name, resolvedType }) => ({ id, name, resolvedType }));
  } else {
    const claim = await exchange("claim", "claimed", "claim-error", 5000);
    if (claim !== true) {
      claimRejected = true;
      throw new Error("编辑任务未获得有效的本机执行许可。请启动一次新的任务。");
    }
    const result = await edit({ page, byId, preview: (id) => previewIds.add(id) });
    if (!Array.isArray(result?.changedIds) || result.changedIds.length === 0) throw new Error("编辑脚本未报告变更节点");
    report.changed = await Promise.all([...new Set(result.changedIds)].map(async (id) => describe(await byId(id))));
    report.checks = result.checks ?? {};
  }

  for (const id of previewIds) {
    try {
      const node = await byId(id);
      const bytes = await node.exportAsync({ format: "PNG", constraint: { type: "WIDTH", value: 1200 } });
      previews.push({ id, bytes: Array.from(bytes) });
    } catch (error) {
      previewErrors.push({ id, error: String(error) });
    }
  }
  report.status = "ok";
}

function exchange(type, accepted, rejected, timeout) {
  return new Promise((resolve) => {
    const message = { type, endpoint: settings.endpoint, report, previews };
    const timer = setTimeout(() => resolve(false), timeout);
    figma.ui.onmessage = (event) => {
      if (event.type === "ready") {
        figma.ui.postMessage(message);
      } else if (event.type === accepted || event.type === rejected) {
        clearTimeout(timer);
        resolve(event.type === accepted);
      }
    };
    if (uiOpened) figma.ui.postMessage(message);
    else {
      uiOpened = true;
      figma.showUI(__html__, { visible: false });
    }
  });
}

async function sendReport() {
  if (claimRejected) {
    figma.closePlugin("本地 Figma 插件停止：" + report.error);
    return;
  }
  const confirmed = await exchange("report", "reported", "report-error", 12000);
  if (!confirmed) console.log("Figma local plugin report", report);
  const outcome = report.status === "ok" ? "本地 Figma 插件执行完成" : "本地 Figma 插件停止：" + report.error;
  figma.closePlugin(confirmed ? outcome : outcome + "（本机未收到回执）");
}

run().catch((error) => {
  report.error = String(error?.message ?? error);
}).then(() => {
  report.previewErrors = previewErrors;
  return sendReport();
});
