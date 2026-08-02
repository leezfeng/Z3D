---
name: open-pr
description: 使用仓库 PR 模板创建 Pull Request。在用户要求开 PR、推送并 PR、或提交分支时使用。
allowed-tools: Bash(git *) Bash(gh *) Read
---

从当前分支创建 Pull Request。

## 1. 预检

```bash
git status
git branch --show-current
git log --oneline main..HEAD
```

停止条件：
- 当前分支为 `main` — 请先创建功能分支
- 分支相对 `main` 无新提交
- 存在用户未要求提交的未提交变更

非 trivial 变更建议构建检查：

```bash
bun typecheck
bun build
```

构建失败时不要开 PR。

## 2. 阅读 PR 模板

模板位于 `.github/pull_request_template.md`。开 PR 前务必阅读 — 以模板章节为准。

```bash
cat .github/pull_request_template.md
```

严格对应模板结构：

- `## 本 PR 做了什么？` — 一段或简短列表；关联 issue 用 `Fixes #123`
- `## 如何验证` — 编号、可执行的审查步骤
- `## 截图 / 录屏` — 视觉变更附链接；纯内部变更写明「无 UI 变更」
- `## 检查清单` — 复制勾选框，勾选已验证项

## 3. 推送并创建

```bash
git push -u origin HEAD
```

检查是否已有 PR：

```bash
gh pr view --json number,url,title,body 2>/dev/null
```

### 3a. 无现有 PR → 创建

用 HEREDOC 传递 body：

```bash
gh pr create --title "简短、带范围前缀的标题" --body "$(cat <<'EOF'
## 本 PR 做了什么？

<描述；关联 issue>

## 如何验证

1. <步骤>
2. <步骤>

## 截图 / 录屏

<link 或「无 UI 变更」>

## 检查清单

- [x] 已用 `bun dev` 本地验证
- [x] 代码风格符合约定（`bun check`）
- [ ] 已更新相关文档（如适用）
- [x] 本 PR 目标分支为 `main`
EOF
)"
```

标题建议 70 字符内，可加范围前缀（`viewer:`、`core:`、`editor:`、`mcp:`）。

### 3b. 已有 PR → 更新描述

勿重复创建。按当前分支内容刷新 body，保留模板结构与审查者有意义的状态。

1. 获取现有 body 与分支历史：

   ```bash
   gh pr view --json number,body -q '.number, .body' > /tmp/existing-pr.txt
   git log --oneline main..HEAD
   git diff --stat main..HEAD
   ```

2. 按四个模板标题逐节重建 body，保留旧 body 中的 `Fixes #123`。
3. 更新：

   ```bash
   gh pr edit <number> --body "$(cat <<'EOF'
   ## 本 PR 做了什么？
   …
   EOF
   )"
   ```

4. 输出 PR URL。

## 4. 回报

- PR URL
- 使用的标题
- 本地 typecheck/build 结果（若已运行）
- 检查清单中未勾选项说明
