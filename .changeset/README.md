# Changesets

本目录保存版本变更意图与发布元信息：想发什么包，就只保留对应的 changeset 文件。

变更写法与发版流程统一见发版技能 [`.agents/skills/release`](../.agents/skills/release/SKILL.md)。发布鉴权由 npm trusted publishing 经 OIDC 完成，仓库与 Actions secrets 都不保存 npm token。
