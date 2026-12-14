# AGENTS

按需读取下列项目资料（标「始终读取」的除外）。大型地图按模块或路径检索。

| 文件 | 何时读 | 何时更新 |
| --- | --- | --- |
| `.agents/docs/PROJECT.md` | 了解项目用途、类别与仓库组织 | 项目用途、组织结构或包边界变化 |
| `.agents/docs/INSTRUCTIONS.md` | 始终读取 | 用户维护，Agent 仅按用户明确要求修改 |
| `.agents/docs/ARCHITECTURE.md` | 涉及业务/技术架构与关键选型 | 换栈、分层、应用边界、包拆合或关键选型变化（同步改 CODE-MAP） |
| `.agents/docs/DEV-STANDARDS.md` | 写代码、做 review | 仅按用户明确要求修改规范（命令/路径变化可同步修正） |
| `.agents/docs/CODE-MAP.md` | 定位模块及跨包依赖（按模块/路径检索） | 模块增删，或路径、入口、职责、依赖边变化；只改相关行 |
| `.agents/docs/INTERNAL-LIBS.md` | 写代码、做 review；调用内部库 API 前 | 内部库增减或检索 slug 变化 |

## 收尾

任何会话修改文件后，交付前对照本次改动同步更新受影响的已有文档，包括包/模块内已有的 `AGENTS.md`、`CODE-MAP.md`、README 和技能正文。只改失真部分，不为记录开发过程另建文档。
