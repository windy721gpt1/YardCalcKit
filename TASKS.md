# YardCalcKit 开发清单
## 首周
- [x] 环境与远程仓库核对，初始化静态构建和锁文件
- [x] P0 先写 T01–T10，再完成校验、体积、采购、报价和格式化
- [x] P0 Topsoil 表单、即时结果、报价折叠、清单、样例覆盖保护和重置
- [x] P0 首页、方法、关于、隐私、联系及静态 SEO
- [x] P1 Mulch 标签模式和 M01–M03、复制及失败回退、尺寸 SVG
- [x] 类型检查、构建、自动化测试、键盘、手机和桌面、网络检查
- [ ] 运营准备，核查三个关键词前十结果及域名历史、商标、费用和可用性
- [ ] 确认域名及反馈邮箱，Cloudflare 正式发布，检查 HTTPS、别名、200、404、canonical、robots 和 sitemap，提交 GSC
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
- [ ] 提交 GSC 并检查核心 URL，待真实访客同意后核对 PVUV。
