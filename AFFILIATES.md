# 多站点联盟模块

YardCalcKit 仍为庭院材料工具站。默认关闭展示，未配置任何真实跳转地址。模块不依赖广告 SDK，不加载联盟像素，不选择个性化广告，不处理订单或结算。

## 配置台账

仅保留六个平台的名称和后台地址。没有账号、审批、佣金、广告主或推广链接记录。以后仅在确认推广资格后为渠道和产品分别设置 approved。本站 enabled 固定为 false，单独设置环境变量不能开启广告。

## 在下一站复用

1. 将 `src/affiliates/` 作为共享模块使用。`catalog.ts` 维护账户和产品。`select.ts` 提供纯 TypeScript 选择逻辑。`Card.astro` 是独立 Astro 展示组件。非 Astro 站点可使用选择结果自行渲染。不要把整个台账导入客户端或把账号资料发给页面。
2. 每站单独创建 `SitePolicy`。核对该域名、流量来源和使用方式符合对应项目的推广资格。只填后台生成、已人工核实的完整 HTTPS 链接和精确主机名。程序校验网址格式和主机名，无法验证佣金归属或后续重定向。下例仅为保留测试域名，不能用于投放。

```ts
import { selectOffer, type SitePolicy } from './affiliates/select'

const policy: SitePolicy = {
  enabled: import.meta.env.YARD_AFFILIATES === 'on',
  origin: 'https://seller.test',
  topics: ['reselling'],
  placements: { '/fees/': ['demo'] },
  links: {
    demo: { host: 'tracking.test', url: 'https://tracking.test/ref/demo' },
  },
}
const offer = selectOffer(policy, Astro.site?.origin, Astro.url.pathname)
```

3. 在 Astro 页面中导入 `Card` 后使用 `{offer && <Card offer={offer}/>}`。按精确路径匹配，含尾部斜杠。依配置顺序选择第一个符合渠道状态、产品审批、主题及链接要求的产品。没有匹配项时不占位置。每页最多一张，放在核心任务完成区之后，不插入表单。保留佣金披露与 sponsored、nofollow、noopener、noreferrer。
4. 构建开关见 `astro.config.mjs`。只有正式构建且显式设置 `AFFILIATES_ENABLED=true` 时才允许展示。YardCalcKit 的站点配置在 `src/affiliate-site.ts`，仅对现有计算器页面开放插槽。换站时同步适配路径、隐私页和同意提示。部署完成后查看正式页面源代码核对目标及披露，勿人为制造点击。静态构建配置按构建时的站点地址判断，不能把同一份已启用的产物复制到未授权站点。
5. 下线单个产品时从该站的 placements 移除，或将共享目录的产品状态改成 paused。关闭全站时移除开关或设置 false。每次变更都需重新构建和发布。

## 统计和验收

卡片不依赖统计。可选的 `bindAffiliateClicks(root, allowed, send)` 返回解除监听函数。当前站点在 PVUV 启用、用户同意且不属于自测、隐私阻止等情形时，按实际点击记录 `affiliate_click`，只带当前工具标识。不发送链接、联盟 ID、用户输入或清单，不影响原四事件会话去重。拒绝统计仍可点击，推广链接内的推荐标识仍有效。新站需按自身隐私策略提供同意判断、工具标识和统计适配器。

- `pnpm test` 检查渠道、主题、路径、链接与优先级。
- `pnpm run test:affiliates` 仅在一次性测试构建注入卖家配置，拦截所有外部请求，验证披露、点击、撤回、无来源跳转、自测及页面隔离。
- `pnpm run verify` 同时覆盖默认关闭、预览、当前庭院站、模拟卖家站和两个计算器。测试不验证真实订单、点击入账或佣金。
