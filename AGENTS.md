# Repository guidance

- 实际问题按用户要做的判断、练习或产物匹配技能描述，先读最匹配的一项 `SKILL.md`。该方法足以交付时直接作答，有独立子问题或比较多种方法的需求时再加载相关技能。仅要求翻译、排版等普通操作时直接完成。
- 仅在制作或维护书籍技能时加载 [book-to-skill](skills/book-to-skill/SKILL.md)。本技能库约定，单独一本书名（可附作者或版次）即表示制作请求。已有其他明确语境或用户要求介绍、阅读笔记、讨论时，按该请求处理。新书籍技能列入下述索引的「书籍转 Skill」分组。按工作区约定，在指定使用项目的 `.agents/skills/` 建立指向包目录的相对链接。

- Add first-party distributable skills directly under `skills/<skill-name>/` and list them in `skills/README.md`.
- List collected open-source skills in `community-skills/README.md` with their purpose, upstream source, and license.
- Keep every skill self-contained; do not import files from sibling skills.
- For reusable workflows, discover commands, delivery targets and evidence from the user's project. Keep organization-specific rules in their owning project. Identify prerequisites of product-specific skills and optional integrations at their point of use.
- Use TypeScript for deterministic helpers. Do not add Python helpers.
- Keep shared repository tooling under `tooling/`; it is not part of a published skill.
- Add optional directories only when they contain resources used by the skill.
- Run `pnpm run check` and `pnpm run test:smoke` after changing skills or helper scripts.
- Preserve safe defaults: inspection commands may run automatically, but mutations, publishing, deployments, external messages, and commands that execute project lifecycle hooks require explicit user authorization.
