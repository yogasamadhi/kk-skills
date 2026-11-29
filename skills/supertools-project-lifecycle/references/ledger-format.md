# 多阶段交付台账

沿用项目已有台账及条目 ID。需要新建 JSON 台账时，复制 [台账模板](../assets/delivery-ledger.json)。已有的交付台账 JSON 可以直接用同一个校验脚本检查。

1. 将约定范围拆成有稳定 ID 的条目，各自填写验收标准和状态。记录新增、延期、取消与阻塞的事项，保留原 ID。阻塞条目在 `notes` 中写明原因。
2. 根据证据更新状态。代码路径可以支持 `implemented`。通过有记录的测试或实际业务验收才能进入 `verified`。发行产物和发布验收可以支持 `release-ready`，目标环境的实际运行证据可以支持 `production-ready`。
3. 按用户要核对的目标状态运行校验，报告未达到目标的条目、缺少的证据和下一步。

## 字段与校验

- `targetStatus` 可设为 `planned`、`in-progress`、`implemented`、`verified`、`release-ready` 或 `production-ready`，默认 `verified`。条目状态还可以是 `blocked`、`deferred` 或 `cancelled`。
- 所有有效条目达到 `targetStatus` 时才设 `declaredComplete: true`。延期和取消的条目保留在台账中，校验完成度时跳过。
- `evidence` 存放相对项目根目录的证据路径，`commands` 只填写实际执行过的验证命令。纯手工验收时，保存可复核的记录并在 `notes` 标明入口与结果。若 `verified` 及以上条目缺少命令，校验器会报 `verification-command-missing`，随验收结论说明这项差异。

```sh
node --experimental-strip-types "$SKILL_DIR/scripts/check-ledger.ts" \
  --ledger "$LEDGER_FILE" --root "$PROJECT_ROOT" --json
```

将 `SKILL_DIR` 设为 Skill 的安装目录，`LEDGER_FILE` 设为台账路径，`PROJECT_ROOT` 设为证据路径的解析根目录。需要在 CI 中让校验错误或未达目标的条目返回非零退出码时，增加 `--fail-on-incomplete`。脚本检查字段、证据路径和完成声明，实际行为以项目的验收结果为依据。
