# 编写架构文档

*如何在 `wiki/architecture/` 下新增或更新页面。*

`wiki/architecture/` 下的页面是架构规则的权威来源。AI Agent 通过 `AGENTS.md` 按需阅读。

## 流程

1. 选定单一主题（每层一页：图层、事件、注册表等）。
2. 创建 `wiki/architecture/<slug>.md`，slug 为短 kebab-case。
3. 在 `wiki/architecture/README.md` 增加条目以便发现。
4. 若 PR 审查需阅读，在 `.agents/skills/review-architecture/SKILL.md` 中链接。

## 页面格式

```markdown
# 页面标题

*一行斜体：本页涵盖内容。*

适用范围：`path/glob/**`。

简短引言。

## 章节

具体指导、代码示例与规则。
```

斜体描述与 `Applies to:` / `适用范围` 行替代旧 Cursor frontmatter，纯 Markdown 各 Agent 均可见。

## 良好实践

- 一页一概念；超过约 500 行应拆分。
- 先规则后示例；先展示正确形态再列禁止项。
- 用反引号路径引用真实源码（如 `packages/core/src/schema/base.ts`）。
- 同一错误出现两次再新增页面，不要预防性堆砌。
- 禁止跨页重复，用链接代替。

## 现有页面

索引见 `wiki/architecture/README.md`。
