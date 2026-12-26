# YardCalcKit 开发与运营清单

## 90 天运营 · 第一个滚动周（2026-12-26 至 2027-01-01）

依据[7 天上线与 90 天运营计划](https://chatgpt.com/space/page_cb552abf7850819184a19a93188e80ce)。提前上线，今天起按上海时间记运营日，原计划 1 月 23 日、2 月 22 日和 3 月 24 日的阶段截止日期保留。本周预算 510 分钟（8.5 小时），含每日巡检。不新增付费服务，不上线未核验的工具，不改核心标题、H1 和 URL。

**每天前 10 分钟**　查首页和两工具是否可访问，查看 [GSC](https://search.google.com/search-console?resource_id=sc-domain%3Ayardcalckit.com)、[Bing](https://www.bing.com/webmasters/sitemaps?siteUrl=https://yardcalckit.com/) 的新增异常与 [PVUV](https://www.pvuv.ai/sites) 事件。记录报表日期及统计窗口，数据延迟记待更新。数量或金额错误优先复现、回退或撤下受影响工具，其他任务顺延。

| 状态 | 运营日 | 分钟 | 当天任务与验收产物 |
|---|---|---:|---|
| 完成 | D1 · 12/26 | 60 | 建立上线基线，复核八页、抓取、别名和错误页，复跑单测，整理五人试用脚本。见下方记录。 |
| 待办 | D2 · 12/27 | 60 | GSC 检查首页、Topsoil、Mulch，逐页记录索引状态、上次抓取和 Google 选择的规范网址。核对 Sitemap 是否已从 7 更新至 8。仅对仍未收录且实时测试通过的 URL 各重试一次，记录回执。核对 Bing IndexNow 明细。 |
| 待办 | D3 · 12/28 | 75 | 核对 PVUV 四事件及来源限制。用真机移动网络从带 ?selftest=1 的首页进入两个工具，检查输入、报价缺失、复制和重置。记录设备、浏览器和问题。确定 5 名试用者，获准联系后发出邀请。 |
| 待办 | D4 · 12/29 | 90 | 对 topsoil calculator 和 mulch calculator 分别记录美国英语自然结果前 10，逐项记录 URL、页面类型、袋数、运费、最低订量、步长与覆盖厚度。输出最多 3 条可验证缺口，不凭推测改页。 |
| 待办 | D5 · 12/30 | 90 | 记录 asphalt calculator 美国英语前 10，核查压实厚度、密度来源和美吨/公吨。按下方脚本完成前 3 人试用，记录独立完成数与卡点。 |
| 待办 | D6 · 12/31 | 75 | 完成余下 2 人试用，按 4/5 门槛判断。对照 2 家美国供应商记录 Gravel 计价单位、密度、最低量和运费规则，缺失项标未知。未约齐则记录实际人数并顺延。 |
| 待办 | D7 · 01/01 | 60 | 复查八页收录及重复页，汇总首周记录。若三核心页仍未收录，核查 GSC 具体原因、规范化及 Cloudflare 事件。列出下周第一优先问题，并安排按 NAPA 和供应商资料交叉核验 3 组 Asphalt 样例，密度未知只算体积。 |

### D1 执行记录 · 12 月 26 日

- [x] 正式版 259ec5a。按公网 sitemap 逐页匿名 GET，8/8 直接返回 HTTPS 200，均有一个 H1、自引用 canonical、无 HTML noindex。标题与描述各有 8 个不同值。robots 允许抓取并声明正式站点地图。HTTP 首页、www 的 Topsoil、Pages 的 Mulch 均 301 到对应 HTTPS 主域路径。不存在的路径返回 404。pnpm test 35/35 通过。
- [x] 合并当日后台验收记录。GSC 之前成功读取 7 页，新增 Terms 后待刷新。三核心页上次显示已发现尚未收录，手动请求报错。Bing Sitemap Success，发现 8 页。IndexNow 202，后台明细待出。全站实际收录数、美国非品牌展示和点击均未知。
- [x] PVUV 当日后台快照约 3 UV、18 PV。事件次数 start 2、complete 2、copy 1，compare 未见。不同快照不混算，未核实同一时间窗的有效会话，少于 30 次开始只观察。拒绝统计者不计入漏斗，不上传来源、尺寸、价格或清单。
- [x] 确认试用评分规则。下述数据为固定虚构样例，实际记录只留匿名编号、工具、是否独立答对及卡点。未联系外部人员。

### 五人试用脚本

从 https://yardcalckit.com/?selftest=1 新标签页开始，要求手填，不演示、不提示按钮位置。前三位做 Topsoil，后两位做 Mulch。结束关闭标签页。

1. Topsoil — “A 20 by 10 ft bed needs 3 inches of topsoil. Allow 10% extra. Bags hold 1.5 cubic feet and cost $3.50 each with free pickup. Bulk soil is $45 per cubic yard in half-yard increments with $25 delivery. What would you buy and what would you pay before tax?”
2. Mulch — “Cover 150 square feet with 2 inches of mulch. A $4 bag covers 12 square feet at 2 inches. Pickup is free. Bulk costs $35 per cubic yard, but delivery is unknown. How many bags would you buy, what would pickup cost, and can you tell which option costs less?”

主持人答案仅供评分。Topsoil 选 37 袋，$129.50，较 2.5 yd³ 散装 $137.50 省 $8。Mulch 13 袋，$52，散装运费未知不能定胜负。独立给出数量、费用与正确比较判断才记通过。少于 4 人通过时先解决重复卡点再复测，不以自动测试代替真人。

### 周报模板

日期范围与数据截止日 ｜ Google、Bing 分开记已收录/已发布 ｜ 美国非品牌展示/点击（排除 YardCalcKit 及空格变体） ｜ 手动完成/开始会话（按工具，排除样例和自测） ｜ 比较、复制分列 ｜ 试用通过/实测人数 ｜ 收入/支出 USD ｜ 实际维护工时 ｜ 下周一项优先改动。缺数据记未知，首周按部分日期处理。连续两周相同需求或 3 人提出才评估加功能。

## 联盟模块 · 本地验收

- [x] 六个平台的空白目录（已清除账号、审核及佣金信息）、站点主题和页面匹配、佣金披露、可选 PVUV 点击统计。庭院站保持关闭。详见 [接入说明](AFFILIATES.md)。
- [x] 40 项单测、类型检查、构建、三种宽度和八页回归、模拟广告站浏览器测试通过。未对外发送测试点击。
- [ ] 未来有匹配站点时再核对该站的推广资格与真实链接。

## 历史开发记录
## 首周
- [x] 环境与远程仓库核对，初始化静态构建和锁文件
- [x] P0 先写 T01–T10，再完成校验、体积、采购、报价和格式化
- [x] P0 Topsoil 表单、即时结果、报价折叠、清单、样例覆盖保护和重置
- [x] P0 首页、方法、关于、隐私、联系及静态 SEO
- [x] P1 Mulch 标签模式和 M01–M03、复制及失败回退、尺寸 SVG
- [x] 类型检查、构建、自动化测试、键盘、手机和桌面、网络检查
- [ ] 运营准备，核查三个关键词前十结果及域名历史、商标、费用和可用性
- [x] 确认域名及反馈邮箱，Cloudflare 正式发布，检查 HTTPS、别名、200、404、canonical、robots 和 sitemap，提交 GSC
## 发布后
- [ ] 邀请 5 人试用，至少 4 人独立读出购买量和费用或缺失信息
- [ ] 每周跟踪收录及美国非品牌点击，统计关闭时完成率记无数据
- [ ] 8–30 天验证 Asphalt 和 Gravel，31–60 天优化排名 8–30 的页面，61–90 天按运营计划门槛评估扩页

## 本地验收记录 · 2026-12-25
- GitHub API 检查时仓库为空，已关联 origin。
- Node 24.14.0，pnpm 11.25.0，Astro 6.4.8。24 项测试通过，类型检查无错误或警告，生成 7 个内容页与 404。
- Chrome 320、390、1280 px 验证无横向滚动。检查键盘切换、样例取消覆盖、负数与重置、复制成功及拒绝回退、报价变更、刷新清空、无脚本正文和 404。交互期间未发起网络请求。
- 独立测试构建已核对 canonical、robots、sitemap、邮箱和 404 noindex。真实邮箱可达性、域名和生产收录尚待上线验收。

## 首次提交前复验 · 2026-12-25
- [x] 31 项引擎测试。合并原先重复的材料用例，覆盖每项字段校验、报价隔离、极小步长、大整数和半美分边界。
- [x] 两个工具页分别实测 T01–T10，Mulch 另测 M01–M03。复核键盘、两种覆盖确认结果、折叠、刷新、无横向滚动、无网络上报及无表单存储。
- [x] 修复复制失败后重试仍显示手动文本框、样例清单缺少报价声明、Mulch 旧容量残留和长尺寸标注消失。
- [x] 七页预览返回 200，检查标题、摘要、H1、内链、无脚本正文、404 和禁止索引。测试正式构建的自引用 canonical、站点地图、联系邮箱与缺少配置时的拦截。
- [ ] 正式域名、邮箱、Cloudflare 自定义域和 GSC 验收留到发布阶段。统计默认关闭，完成率无数据。

## Cloudflare Pages 预览 · 2026-12-25
- [x] 已关联 GitHub 仓库，main 推送触发自动构建。Pages 将 main 标为 Production branch，应用使用预览配置，未设置 RELEASE、SITE_URL、CONTACT_EMAIL。
- [x] https://yardcalckit.pages.dev/ 公开可访问。Node 24.14.0、pnpm 11.25.0，执行 pnpm build，输出 dist。
- [x] HTTPS 重试后七页均返回 200，逐页确认 noindex，robots.txt 禁止抓取，sitemap 无 URL，未找到的页面返回 404。静态文件与本地版本内容相符。
- [x] 线上浏览器核对 Topsoil 样例 37 袋、袋装省 $8.00，Mulch 样例 25 cu ft、13 袋，报价不完整时不比价。

## GA4 模块本地验收 · 2026-12-25
- [x] 实现 start、complete、compare、copy。仅发送 tool 自定义参数，隔离样例、重置、手填与自测。
- [x] 更新英文隐私页和按标签页选择的同意控件，默认不加载 Google 标签。未接入广告。
- [x] 验证跨工具和标签页隔离、30 分钟临界点、刷新去重、同价、复制失败、撤回、隐私信号、存储和脚本被阻止时的行为。
- [x] pnpm run verify 通过。35 项单元测试、类型检查、静态构建、三种宽度的页面回归、发布配置和隔离 GA4 浏览器验收。预览构建不含 GA4 加载代码。
- [ ] 正式启用前，按 README 复核媒体资源配置、自动采集和真实接收结果。本次未连接真实 GA4，未发布，统计数据记为无数据。

## PVUV.ai 接入 · 2026-12-26
- [x] 优先使用 PVUV，保留 GA4 备用，两者互斥。复用四项事件、明确同意、撤回、自测和预览隔离，更新英文隐私说明。
- [x] 35 项单元测试、类型检查、构建、浏览器回归和 PVUV 模拟测试通过。另用官方 f.js 进行隔离验证，拦截到 pageview、start、complete、compare、copy，未包含测试尺寸、价格、查询及片段标记。
- [x] 已在 PVUV 创建 YardCalcKit 站点，确认域名 yardcalckit.com 和公开站点 ID `AkdWNCM7`，保留报表时区 Asia/Shanghai。验证正式主域名限制、预览分支和域名不匹配时的隔离。
- [ ] 待获准发布和采集后开启 PVUV，核对真实后台接收、流量分类及四个事件。目前统计关闭，未部署本次改动，GA4 媒体资源暂不创建。

## 联系邮箱 · 2026-12-26
- [x] Cloudflare Email Routing 已启用，收件地址已验证，`contact@yardcalckit.com` 转发规则为 Active，Catch-all 保持关闭。
- [x] 使用 `CONTACT_EMAIL=contact@yardcalckit.com` 临时构建，确认联系页邮件链接正确，8 个 HTML 文件均未出现个人 Gmail 地址。
- [x] 站长确认已收到转发测试邮件，正式联系地址为 contact@yardcalckit.com。

## 正式发布
- [x] 向 Cloudflare Pages 添加主域名，配置 main 正式构建、PVUV 和别名重定向。
- [x] 6e13f6d 正式部署成功。HTTPS 七页 200、自引用 canonical、无 noindex，robots 允许抓取，sitemap 七条，缺失页 404。联系邮箱启用 Cloudflare 邮件保护，PVUV 隔离页可访问。
- [x] Cloudflare Bulk Redirects 的 yardcalckit_aliases 列表已生效。www 和默认 Pages 域名实测 301，保留路径和查询参数。
- [x] GSC 域名验证通过，保留 Cloudflare TXT。sitemap.xml 提交成功，Google 已发现 7 页。首页、Topsoil、Mulch 显示已发现尚未收录，首页实时测试可编入索引。
- [ ] Google 手动请求收录均返回提交错误，首页重试仍失败。稍后复查三页并对未收录页重试。待真实访客同意后核对 PVUV。

## 通用上线清单复核
- [x] 完成[逐项复核](LAUNCH-AUDIT.md)，记录公网检查、本地回归与待验证事项。
- [ ] 优先改善小屏首页选材入口，核对来源归因限制和实际访问。
- [ ] 补充分享元数据、分享图和图标，评估结构化数据、服务条款及可用性监控。

## P0 / P1 补强 · 2026-12-26
- [x] 手机首页两张卡片在 320×568 内完整显示。PRD 限制自定义参数为工具标识，继续隔离来源和输入值。
- [x] 新增分享卡片、图标、结构化数据、Terms 和 llms.txt，站点地图扩至八页。
- [x] Lighthouse 12.8.2 手机模拟，本地正式构建首页、Topsoil、Mulch 的性能、无障碍、最佳实践及 SEO 均为 100，LCP 0.9 秒，CLS 0。真实用户指标另行观察。
- [x] PVUV 后台已见访问量，IndexNow 八个网址提交返回 202，尚不代表收录。
- [x] Bing 采用正式域名首页验证标签，无需 Google Search Console 全账号只读权限。保留标签以持续验证。
- [x] 259ec5a 已部署，Bing 单站验证完成，Sitemap 为 Success，发现 8 个网址。未授予跨站 GSC 权限。
- [x] Cloudflare 七日记录中 BingBot 允许 4 次，GPTBot 和 PerplexityBot 各 1 次。ChatGPT-User 与 OAI-SearchBot 单独拦截关闭，暂无请求记录。
- [x] PVUV 后台收到 start 2、complete 2、copy 1，属性均为 tool。compare 已通过本地测试，尚无后台样本。
- [ ] 后续观察实际收录、IndexNow 明细、ChatGPT 搜索和代理访问、compare 事件及真机表现。
