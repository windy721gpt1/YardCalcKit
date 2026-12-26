# YardCalcKit

美国庭院材料计算器。使用 Node 24、pnpm 11、Astro 6 和原生 CSS。Windows PowerShell 如限制脚本，可用 pnpm.cmd 代替 pnpm。

## 开发与验证

```sh
pnpm install --frozen-lockfile
pnpm dev
```

提交前执行 `pnpm run verify`，或依次运行以下命令。浏览器测试使用本机 Chrome，可用 CHROME_PATH 指定可执行文件绝对路径。验收时不设置生产发布变量。

```sh
pnpm test
pnpm check
pnpm build
pnpm run test:ui
pnpm run test:release
pnpm run test:ga4
pnpm run test:pvuv
pnpm preview --host 127.0.0.1 --port 4321
```

- src/engine.ts 处理十进制校验、分数运算、采购和报价。difference 单位为美分，正值代表袋装更便宜。
- src/materials.ts 保存英文内容、标签模式、样例和复核日期。新增材料时核验公式与来源，补齐测试后再开放入口。
- src/pages/[slug].astro 生成工具页。src/client.ts 只在浏览器内读表单、更新结果和复制清单。
- tests/engine.test.mjs 测试纯函数。tests/browser.mjs 在 320、390 和 1280 px 验收预览构建，390 px 时还会执行 tests/flows.mjs，在两个实际表单分别走完 T01–T10，并在 Mulch 验证 M01–M03。剪贴板通过模拟成功和拒绝测试，避免覆盖本机剪贴板。
- tests/release.mjs 在临时目录用保留测试域名检查正式构建和发布配置，不修改预览产物，不连接托管服务。
- tests/ga4-browser.mjs 用临时构建、模拟域名、测试 ID 和请求拦截核对浏览器事件队列。它不加载真实 Google 脚本，不证明 GA4 已收到事件。

## 统计（默认关闭，优先 PVUV.ai）

已在 [PVUV 控制台](https://www.pvuv.ai/sites)添加 YardCalcKit，报表时区为 `Asia/Shanghai`。构建配置中的公开站点 ID `AkdWNCM7` 仅用于 `https://yardcalckit.com`，无需 API 令牌。获准发布和采集后，在正式构建环境设置 `PVUV_ENABLED=true`，保持 GA4 关闭。无需设置 `PVUV_SITE_ID`，该变量仅用于覆盖默认 ID，显式留空会停用统计。

若同时启用，PVUV 优先，即使 ID 无效也不回退到 GA4。可移除 PVUV 开关后重建以停用。切换服务时需重新取得针对相应服务的同意。

用户同意后，八个公开页面通过[官方脚本](https://www.pvuv.ai/zh/docs)计量页面浏览和访问者。脚本在同源空白文档中运行，只使用当前页面路径，不带来源、查询参数及锚点。关闭传感器、下载、退出意图、广告防护和单页路由统计。脚本默认监听器接触不到主表单的交互。来源归因、交互质量与机器人判定可能和直接嵌入不同。撤回同意会移除统计文档，SDK 可能在卸载时发出本次页面的结束事件。Cookie 和本地存储由浏览器共享，选择按标签页生效。详见 [PVUV 隐私政策](https://www.pvuv.ai/privacy)。

`pnpm run test:pvuv` 使用模拟脚本和请求拦截，覆盖八页、延迟加载、四个事件、授权、撤回和自测。正式启用时还要核对 PVUV 后台的域名、访问量、流量分类、四个事件及 tool 参数。

项目不依赖统计运行。未采集时记录为“无数据”。默认预览构建不含 PVUV 站点 ID、PVUV 脚本地址和 GA4 发送逻辑。开发服务器、非正式分支、域名不匹配及 pages.dev 均不采集。维护者在正式站自测时从带 `?selftest=1` 的 URL 进入，整标签页停用统计，关闭该标签页结束自测。不要用普通访客的已同意会话自测。

每个工具在同一标签页内按 30 分钟无活动划分会话。sessionStorage 只存选择、自测标志、活动时间与已计事件名，刷新和 Reset 不重复计数。Reset 结束样例状态。样例和样例修改均不参与统计。手填和复制只计同意后的操作，无历史补报。

| 事件 | 首次满足条件 |
| --- | --- |
| start | 手动编辑数字字段，单纯切换模式不计 |
| complete | 本次会话已开始且体积有效 |
| compare | 两侧税前总价完整，零运费和同价有效 |
| copy | 手填清单写入剪贴板成功，失败回退不计 |

只有自定义参数 `tool`，白名单为 `topsoil` 和 `mulch`。按工具用 complete 事件数除以 start 事件数。少于 30 次开始仅观察。此口径仅覆盖同意且成功采集的访问，不等同于 GA4 自带的会话数。

### GA4 备用方案（暂不启用）

1. 先检查 GA4 Web 数据流。关闭[增强型衡量](https://support.google.com/analytics/answer/9216061?hl=en)、用户提供的数据收集、Google Signals 和广告关联。将 `tool` 注册为事件范围自定义维度。核对保留期限和隐私披露。不要向前端提供 API 秘钥。
2. 网站只向 Google 标签提交上述四种业务事件及 tool。即使关闭自动 page_view，Google 标签仍可能处理标识符、网络和设备信息并产生[自动事件](https://support.google.com/analytics/answer/9234069?hl=en)。若要求整个网络请求绝对只有两个字段，保持关闭。上线前先在单独获准的测试媒体资源中复核实际请求及接收结果。
3. 仅在正式构建配置完整并获准采集后，同时设置 `GA4_ENABLED=true` 和 `GA4_MEASUREMENT_ID`（G- 加 10 位大写字母或数字）。任一缺失或格式错误均关闭。关闭时移除开关并重新构建。
4. [基础同意模式](https://developers.google.com/tag-platform/security/concepts/consent-mode)下，当前标签页选择 Allow analytics 后，首次符合条件的事件才会加载 Google 标签。计算器下方和隐私页均可撤回。同意仅针对分析，广告权限始终拒绝。DNT、GPC 或标签页存储不可用时停用。

## 可选联盟模块

详见 [六个渠道的配置、接入及验收](AFFILIATES.md)。本站未启用推广，默认不展示联盟卡片。

## Cloudflare 静态发布

使用 main 分支，构建命令 pnpm build，输出目录 dist。使用 Node 24 和 package.json 指定的 pnpm 版本。默认预览包含 noindex、禁止抓取的 robots.txt 和空 sitemap。预览环境不配置正式发布变量。

Cloudflare Pages 的 yardcalckit.pages.dev 项目 main 分支默认启用正式构建，使用 https://yardcalckit.com、contact@yardcalckit.com 和 PVUV。显式设置 RELEASE=preview 或 PVUV_ENABLED=false 可分别恢复预览或关闭统计，修改后需重新构建。其他环境正式构建需指定 RELEASE=production、SITE_URL 和 CONTACT_EMAIL。邮箱会出现在公开页面中。

上线时配置别名到主域的永久重定向。核对八个页面的 HTTPS、200、自引用 canonical、联系地址和 404。确认 robots.txt 和 sitemap.xml 后提交 Google Search Console。详见 TASKS.md。
