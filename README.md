<p align="center"><img src="docs/assets/hero.svg" alt="PageNest Companion — 连接阅读、互动与内容" width="100%"></p>

<p align="center"><strong>为 WordPress 长文增加段落互动、章节导航与可选站点功能。</strong><br>Reading interactions, content guides and media presentation for WordPress.</p>

<p align="center">
  <img alt="WordPress 6.0+" src="https://img.shields.io/badge/WordPress-6.0%2B-21759b">
  <img alt="PHP 8.0+" src="https://img.shields.io/badge/PHP-8.0%2B-777bb4">
  <a href="LICENSE"><img alt="GPL-2.0-or-later" src="https://img.shields.io/badge/license-GPL--2.0--or--later-52796f"></a>
</p>

<p align="center"><a href="#开始使用">开始使用</a> · <a href="#english-quick-start">English</a> · <a href="docs/SHOWCASE.md">实际效果</a> · <a href="docs/index.md">文档</a> · <a href="docs/USAGE.md">安装指南</a> · <a href="CHANGELOG.md">更新记录</a></p>

> 当前源码版本为 **1.12.11**。本版更新见 [更新记录](CHANGELOG.md#11211)。安装包与发行状态以仓库 **Releases** 为准。

[我的阅读](docs/USAGE.md#我的阅读与独立内容导览) 可按上次阅读时间排列本机记录。选择 “最早优先”，从搁置最久的文章读起。用 “整理稍后读” 移出文章后，仍可从最近阅读回到原章节。[常用工具](docs/USAGE.md#查找和打开工具) 可按名称、说明或支持的简称查找。保存的快捷入口跟随当前浏览器。

系列目录可在阅读设置中明确关联，章节返回、主题侧栏与 SEO 共用公开目录路径。旧文档可由服务器显式绑定系列，保留原内容与章节顺序。配置细节见 [扩展接口](docs/EXTENDING.md#系列目录关系)。

## 让阅读之外的操作有处可去

读者可以围绕具体段落交流，沿章节顺序继续阅读，为文章点赞。站长可以按需开启搜索、分享信息、媒体展示和社交登录，而不用把这些功能写进主题。

Companion 与 PageNest 配合提供完整的阅读入口；其他主题也能使用独立评论抽屉。内容仍由 WordPress 管理，可选模块需要明确配置，不会自动批量迁移文章。

## 实际效果

![PageNest Companion 原生画廊在合成阅读页中的效果](docs/assets/gallery-reading.png)

_下图来自 1.6.0 发布前的合成 WordPress／PageNest 截图，画廊使用合成图片；不是当前候选新增界面的验收截图。更多[阅读、编辑与管理效果](docs/SHOWCASE.md)。_

## 你能用它做什么

| 目标                     | 提供的功能                                                       | 使用入口                                       |
| ------------------------ | ---------------------------------------------------------------- | ---------------------------------------------- |
| **围绕正文交流**         | 逐篇启用段落评论、本人编辑与冲突保护、文章点赞、普通评论邮件通知 | [阅读与互动](docs/USAGE.md#章节段落评论和点赞) |
| **连续阅读一个系列**     | 同名系列与章节顺序、按阅读权限展示上下篇                         | [阅读设置](docs/USAGE.md#后台阅读设置)         |
| **帮助内容被找到与分享** | 可选搜索建议、分类／系列筛选、SEO 与单篇分享预览                 | [搜索与分享](docs/USAGE.md#内容发现与基础-seo) |
| **展示图片与文件**       | 可选画廊、键盘灯箱、PDF 查看器与媒体文件夹                       | [媒体展示](docs/USAGE.md#可选媒体展示)         |
| **接入站点账号与通知**   | 可选社交登录、Brevo 邮件与 Turnstile 原生表单验证                | [账号与服务](docs/USAGE.md#社交账号与恢复邮箱) |
| **扩展站点能力**         | 可选内容模块、通用工具宿主与管理员页面测速                       | [扩展文档](docs/index.md#开发与可选模块)       |

**1.6.0 已提供：** 需读者同意的本机 “我的阅读”、本人的评论与私人笔记入口、独立内容导览编辑、原生画廊／PDF 创作与只读模块诊断。详见[使用指南](docs/USAGE.md#我的阅读与独立内容导览)。本机记录默认独立保存在浏览器中；私人记录继续在服务端校验本人权限。

**1.10.0 新增：** 默认关闭的[站内回复通知](docs/USAGE.md#站内回复通知)。管理员启用后，登录读者可主动查看最近回复、标记已读并设置独立接收偏好；仅处理启用期间的新回复，不补发历史通知。

**1.11.0 新增：** 单站点 WordPress 可选的手动账号阅读同步，需管理员启用及读者单独同意；保留本机记录，可撤回并清除账号数据。见[使用说明](docs/USAGE.md#我的阅读与独立内容导览)与[更新记录](CHANGELOG.md#1110)。

**1.12.2 修复：** 本机稍后读与新阅读位置仅在公开、无密码的文章中采集，工具总览等页面不再显示稍后读。已有页面记录仍可查看和移除，全局 “我的阅读” 入口保持可用。资源目录同时新增 35 种语义图标与随筛选显隐的分组简介。

**1.12.0 新增：** 自动阅读位置与阅读偏好分别征求同意，旧本机历史仍需手动合并；删除记录后旧设备不能自动传回。配合 PageNest 1.8.0 可同步字号、宽度与阅读配色，并保留原本机设置。见[使用说明](docs/USAGE.md#自动阅读与阅读偏好)。

## 开始使用

需要 **WordPress 6.0+、PHP 8.0+**；安装目录保持 `pagenest-compatibility`。

1. 从仓库的 **Releases** 下载插件安装 ZIP，在后台 **插件 → 安装插件 → 上传插件** 安装并启用。
2. 打开 **设置 → PageNest 设置 → 阅读互动**，选择所需的段落评论、章节导航和点赞功能。
3. 编辑一篇文章，在 “PageNest 阅读功能” 中明确启用段落评论，填写系列名称及章节顺序，然后保存。
4. 使用不同账号检查互动，再退出登录确认访客只能阅读公开内容。

管理员停用段落评论会保留已有评论。新文章默认不启用段落评论。已有相同功能的插件或桥接代码应先核对职责，升级与旧存储接入见[使用指南](docs/USAGE.md#旧版升级与兼容范围)。

## English quick start

PageNest Companion requires WordPress 6.0 or later and PHP 8.0 or later. In **Releases**, download the attached `pagenest-compatibility-<version>.zip`. Go to **Plugins → Add New Plugin → Upload Plugin** in WordPress and activate the plugin. Keep the `pagenest-compatibility` directory when upgrading.

**What changed in 1.12.11**

- **[My reading](docs/USAGE.md#我的阅读与独立内容导览).** Choose **Oldest first** to revisit articles by their last reading time. Filter by title or record type, then use **Organize Read later** to remove selected flags on this device. Recent reading, saved positions and account records stay intact. You can undo the latest change while the panel stays open.
- **[Tool directory](docs/USAGE.md#查找和打开工具).** Search visible descriptions and supported short names in the directory and the pin picker. Pins still require a public, eligible local link.

[Release notes](CHANGELOG.md#11211) · [Installation guide](docs/USAGE.md#安装与启用)

**What changed in 1.12.10**

The notification toolbar can wrap on narrow screens. At larger text sizes, the page indicator and Close button leave more room for the focused notification.

**What changed in 1.12.9**

- **Pinned tools.** Select up to four eligible tools across device groups. Pins stay in this browser. To remove them all, choose **Clear pins** and **Save**. If the directory has no matches, you can widen the search while keeping your keywords.
- **My reading.** Choose **Undo removal** to restore the most recently removed device record while the option is visible. The article must still be public. Clearing the list requires confirmation and includes hidden records in both **Recent reading** and **Read later**. Account records stay intact.
- **Notifications.** After marking the last unread item on a page as read, continue from the nearest remaining link. Pressing Enter again follows that link. The filter and expanded preferences stay in place.
- **Search.** Series suggestions use a smaller query for up to 200 published posts without passwords. If an extension registers a metadata filter during the query, the list follows that filter.

## 两个组件，各自维护清楚的职责

![主题、Companion 与独立扩展的职责示意图](docs/assets/overview.svg)

PageNest 负责首页、目录、视觉和布局；Companion 负责互动、功能配置与服务端权限。经验奖励政策、浏览器工具、游戏与私人服务由独立可选实现提供，不随本插件安装包分发。

可选服务由管理员逐项启用，旧负责人仍运行时不自动接管。社交账号按应用身份关联，不按邮箱合并；配置和真实供应商验证见手册。MathJax 2.7.7 按主题特性从 cdnjs 加载，会产生第三方请求，库文件不随包发行。

## 文档与参与

[文档导航](docs/index.md)按日常使用、站点配置和开发扩展组织说明：

- [使用指南](docs/USAGE.md)：安装、阅读互动、权限、媒体、搜索、账号与升级。
- [实际效果](docs/SHOWCASE.md)：真实合成站的阅读、编辑与管理截图。
- [扩展接口](docs/EXTENDING.md)：显式服务器配置、内容模块及兼容契约。
- [工具宿主](docs/tools.md)与[页面测速](docs/performance.md)：独立可选模块的配置、实现边界与验收要求。
- [贡献指南](CONTRIBUTING.md)与[发行指南](docs/RELEASING.md)：本地检查、真实 WordPress 测试和安装包。

采用 **[GPL-2.0-or-later](LICENSE)**，版权归 PageNest Contributors（2026）所有。外部插件与远端加载库保留各自许可证。
