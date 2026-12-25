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
pnpm preview --host 127.0.0.1 --port 4321
```

- src/engine.ts 处理十进制校验、分数运算、采购和报价。difference 单位为美分，正值代表袋装更便宜。
- src/materials.ts 保存英文内容、标签模式、样例和复核日期。新增材料时核验公式与来源，补齐测试后再开放入口。
- src/pages/[slug].astro 生成工具页。src/client.ts 只在浏览器内读表单、更新结果和复制清单。
- tests/engine.test.mjs 测试纯函数。tests/browser.mjs 在 320、390 和 1280 px 验收预览构建，390 px 时还会执行 tests/flows.mjs，在两个实际表单分别走完 T01–T10，并在 Mulch 验证 M01–M03。剪贴板通过模拟成功和拒绝测试，避免覆盖本机剪贴板。
- tests/release.mjs 在临时目录用保留测试域名检查正式构建和发布配置，不修改预览产物，不连接托管服务。

## Cloudflare 静态发布

使用 main 分支，构建命令 pnpm build，输出目录 dist。使用 Node 24 和 package.json 指定的 pnpm 版本。默认预览包含 noindex、禁止抓取的 robots.txt 和空 sitemap。预览环境不配置正式发布变量。

仅在生产构建环境设置 RELEASE=production、SITE_URL（确认的 HTTPS 主域名，不含路径）、CONTACT_EMAIL（可公开的有效邮箱）。缺少配置会终止正式构建。邮箱会出现在公开页面中。

上线时配置别名到主域的永久重定向。核对七个页面的 HTTPS、200、自引用 canonical、联系地址和 404。确认 robots.txt 和 sitemap.xml 后提交 Google Search Console。详见 TASKS.md。
