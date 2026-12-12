# Codex Skills · 英语教学与课程视频制作

把英语知识讲解、绘本课程片头和教学视觉制作，整理成可复用的 Codex 技能。每个技能配有操作说明、制作参考和示例工程，方便从现有案例出发，替换内容、调整节奏并导出自己的作品。

## 选择适合的技能

| 技能 | 适合做什么 | 制作说明与源码 | 安装包 |
| --- | --- | --- | --- |
| **英语知识动画短片** | 用中文讲解、英文例句、时间轴和人物动作讲清一个语言问题 | [查看 Skill](skills/video-production/english-explainer-video/SKILL.md) | [下载 ZIP](downloads/video-production/english-explainer-video.zip) |
| **纸片拼贴课程片头** | 制作完整字母落下、破纸转场、彩纸词卡和配音逐词强调的课程片头 | [查看 Skill](skills/video-production/paper-collage-intro/SKILL.md) | [下载 ZIP](downloads/video-production/paper-collage-intro.zip) |

### 英语知识动画短片

围绕一个可观察、可判断的语言问题组织画面，配合句子拆解、同步音效和双语配音。附 Remotion 示例工程，可用于改编选题、口播、分镜和成片。

### 纸片拼贴课程片头

先制作有真实纸张质感的素材，再分层编排动作。支持完整片头、独立品牌片段和课程标题片段；可按实际配音安排词卡放大与回落，并加入自己的品牌元素。附 Canvas 模板，以及同系列课件背景、老师位和独立字幕前景的制作规范。

## 效果示例

![Funny Story 制作示例：字母片头、配音标题页、纸张背景和独立字幕前景](skills/video-production/paper-collage-intro/assets/examples/overview.jpg)

上图来自 Funny Story 项目，用于展示风格与可制作的内容。机构标识由用户提供；制作自己的项目时，替换品牌、课程名和素材。示例工程不附用户配音，需提供自己的录音并按实际时间对齐。

## 怎么使用

1. 在上方表格选择技能，下载对应 ZIP。
2. 解压并将需要的技能文件夹放入 Codex 的 `skills` 目录。英语知识动画迁移包先查看包内《先读我_安装与试用》。
3. 在新一轮对话中调用技能，并提供课程内容、参考画面和已有素材。导出视频前，按对应 Skill 检查运行依赖。

**制作英语知识短片**

> 使用 $english-explainer-video，用中文讲解和英文例句，做一个讲清非谓语用法的动画短片。先给我口播和画面方案。

**制作绘本课程片头**

> 使用 $paper-collage-intro，为《Good Morning》第二次课制作纸张拼贴片头，沿用 Funny Story 风格，时长约 8 秒。

**按配音调整标题动画**

> 使用 $paper-collage-intro，按我提供的录音对齐 What / Do / You / See? 四张词卡的放大动作，加轻微纸声，并加入我的品牌元素。

## skills 和 downloads 有什么区别？

| 目录 | 存放内容 | 什么时候使用 |
| --- | --- | --- |
| [`skills/`](skills/) | 可编辑的技能源码，包括 `SKILL.md`、参考文档、脚本和模板素材 | 在线阅读、修改技能、检查实现 |
| [`downloads/`](downloads/) | 将相关技能和所需文件打包好的 ZIP | 下载安装、迁移到其他电脑 |

两者是**源码与安装包的关系**，不是两个不同的技能。同一技能会同时出现在源码目录和下载包中，因此内容会有重叠；安装包还可能附带迁移说明或配套技能。

维护时以 `skills/` 为准，更新后重新打包到 `downloads/`。使用者选择下载包安装，或从源码目录复制对应技能文件夹即可，无需重复安装两份。
