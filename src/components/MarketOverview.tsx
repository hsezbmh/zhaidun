import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Edit3,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  ConvertibleBond,
  DEFAULT_MARKET_CONTEXT,
  evaluateBondStrategy,
  evaluateMarketPosition,
  MarketContext,
} from '../engine/strategyEngine';

interface MarketOverviewProps {
  market: MarketContext;
  onUpdateMarket: (next: MarketContext) => void;
  bonds: ConvertibleBond[];
  onNavigateTab: (tab: 'overview' | 'screener' | 'guardrail' | 'deploy', preset?: 'rule4_strict' | 'rule3_sweetspot' | 'entertainment_only' | 'all') => void;
  onSelectBond: (bond: ConvertibleBond) => void;
}

export const MarketOverview: React.FC<MarketOverviewProps> = ({
  market,
  onUpdateMarket,
  bonds,
  onNavigateTab,
  onSelectBond,
}) => {
  const [editingMedian, setEditingMedian] = useState(false);
  const [medianInput, setMedianInput] = useState(String(market.currentMedianPrice));

  const pos = evaluateMarketPosition(market);

  const evaluated = bonds.map((bond) => ({
    bond,
    eval: evaluateBondStrategy(bond),
  }));

  const coreCount = evaluated.filter((x) => x.eval.tier === 'core_arbitrage').length;
  const sweetSpotCount = evaluated.filter((x) => x.eval.tier === 'credit_sweet_spot').length;
  const entertainmentCount = evaluated.filter((x) => x.eval.tier === 'entertainment_cap').length;
  const excludedCount = evaluated.filter((x) => x.eval.tier === 'fundamental_exclude').length;

  const topOpportunities = evaluated
    .filter((x) => x.eval.tier === 'core_arbitrage' || x.eval.tier === 'credit_sweet_spot')
    .sort((a, b) => {
      if (a.eval.tier !== b.eval.tier) {
        return a.eval.tier === 'core_arbitrage' ? -1 : 1;
      }
      return b.eval.whiteKnightScore - a.eval.whiteKnightScore;
    })
    .slice(0, 4);

  const handleSaveMedian = () => {
    const num = Number.parseFloat(medianInput);
    if (Number.isFinite(num) && num >= 70 && num <= 200) {
      onUpdateMarket({
        ...market,
        currentMedianPrice: Number(num.toFixed(3)),
        updatedDate: new Date().toISOString().slice(0, 10),
      });
    } else {
      setMedianInput(String(market.currentMedianPrice));
    }
    setEditingMedian(false);
  };

  // 水位尺 SVG 比例坐标（范围 90 ~ 140 元）
  const scaleMin = 90;
  const scaleMax = 140;
  const toPct = (v: number) => Math.min(100, Math.max(0, ((v - scaleMin) / (scaleMax - scaleMin)) * 100));

  const histPct = toPct(market.historicalLowMedian);
  const y2024Pct = toPct(market.year2024BottomMedian);
  const currPct = toPct(market.currentMedianPrice);

  return (
    <div className="space-y-6">
      {/* 核心水位看板 — 策略①与②联合锚点 */}
      <section className="rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>全市场估值水位</span>
              <span aria-hidden="true">·</span>
              <span>策略第 ①② 条</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">更新 {market.updatedDate}</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              {editingMedian ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.001"
                    value={medianInput}
                    onChange={(e) => setMedianInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveMedian()}
                    aria-label="当前转债价格中位数"
                    className="w-32 px-3 py-1.5 text-xl font-mono font-bold tabular-nums rounded-lg border border-[#0F4C81] bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleSaveMedian}
                    className="min-h-[40px] px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[#0F4C81] text-white hover:bg-[#0c3d68] transition-colors whitespace-nowrap"
                  >
                    保存
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMedianInput(String(market.currentMedianPrice));
                      setEditingMedian(false);
                    }}
                    className="min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <>
                  <h1 className="text-3xl sm:text-4xl font-bold tracking-tight font-mono tabular-nums text-slate-900 dark:text-white">
                    {market.currentMedianPrice.toFixed(3)}
                    <span className="text-base font-sans font-medium text-slate-500 dark:text-slate-400 ml-1">元</span>
                  </h1>
                  <span className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                    {pos.regimeLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMedianInput(String(market.currentMedianPrice));
                      setEditingMedian(true);
                    }}
                    className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 text-xs font-medium text-[#0F4C81] dark:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    更新中位数
                  </button>
                  {market.currentMedianPrice !== DEFAULT_MARKET_CONTEXT.currentMedianPrice && (
                    <button
                      type="button"
                      onClick={() => onUpdateMarket(DEFAULT_MARKET_CONTEXT)}
                      className="inline-flex items-center gap-1 min-h-[36px] px-2 py-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      恢复126.121
                    </button>
                  )}
                </>
              )}
            </div>

            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {pos.regimeAdvice}
            </p>
          </div>

          {/* 右侧核心回调缓冲数字 */}
          <div className="grid grid-cols-2 sm:grid-cols-2 gap-3 lg:w-80 shrink-0">
            <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">距24年大底 (105元)</div>
              <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400">
                -{pos.dropTo2024Bottom.toFixed(2)}元
              </div>
              <div className="mt-0.5 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                回撤幅度 {pos.dropTo2024Pct.toFixed(1)}%
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">距历史极值底 (95元)</div>
              <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-rose-700 dark:text-rose-400">
                -{pos.dropToHistoricalLow.toFixed(2)}元
              </div>
              <div className="mt-0.5 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                极端回撤 {pos.dropToHistPct.toFixed(1)}%
              </div>
            </div>
          </div>
        </div>

        {/* 可视化价格中位数水位尺 */}
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-3">
            <span>历史价格中位数区间标尺（90元 — 140元）</span>
            <span className="font-mono tabular-nums">极端下跌风险 ≈ 20元+</span>
          </div>

          <div className="relative h-12 select-none">
            {/* 底轨分段 */}
            <div className="absolute top-4 left-0 right-0 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
              <div
                style={{ width: `${y2024Pct}%` }}
                className="h-full bg-emerald-500/75 dark:bg-emerald-500/60"
              />
              <div
                style={{ width: `${Math.max(0, toPct(118) - y2024Pct)}%` }}
                className="h-full bg-sky-500/60 dark:bg-sky-500/50"
              />
              <div
                style={{ width: `${Math.max(0, 100 - toPct(118))}%` }}
                className="h-full bg-amber-500/70 dark:bg-amber-500/60"
              />
            </div>

            {/* 历史最低 95元 刻度 */}
            <div
              style={{ left: `${histPct}%` }}
              className="absolute top-2.5 -translate-x-1/2 flex flex-col items-center"
            >
              <div className="w-0.5 h-5 bg-emerald-700 dark:bg-emerald-400" />
              <span className="mt-1 text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                95 历史底
              </span>
            </div>

            {/* 24年大底 105元 刻度 */}
            <div
              style={{ left: `${y2024Pct}%` }}
              className="absolute top-2.5 -translate-x-1/2 flex flex-col items-center"
            >
              <div className="w-0.5 h-5 bg-slate-600 dark:bg-slate-300" />
              <span className="mt-1 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                105 24年底
              </span>
            </div>

            {/* 当前中位数指针 */}
            <div
              style={{ left: `${currPct}%` }}
              className="absolute top-1 -translate-x-1/2 flex flex-col items-center"
            >
              <div className="w-4 h-4 rounded-full bg-[#0F4C81] dark:bg-sky-400 border-2 border-white dark:border-[#121A26] shadow-sm" />
              <span className="mt-2.5 text-[11px] font-semibold font-mono tabular-nums text-[#0F4C81] dark:text-sky-300 whitespace-nowrap">
                当前 {market.currentMedianPrice.toFixed(1)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 策略池快捷分布（4列可点击筛选入口） */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('screener', 'rule4_strict')}
          className="text-left rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-4 hover:border-[#0F4C81] dark:hover:border-sky-500 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">核心套利池 · 规则④</span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F4C81] transition-colors" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {coreCount} <span className="text-xs font-sans font-normal text-slate-500">只</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            0~5% YTM · 100~110元 · ≤1年
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('screener', 'rule3_sweetspot')}
          className="text-left rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-4 hover:border-[#0F4C81] dark:hover:border-sky-500 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-amber-700 dark:text-amber-400">高性价比池 · 规则③</span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F4C81] transition-colors" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {sweetSpotCount} <span className="text-xs font-sans font-normal text-slate-500">只</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            2~10% YTM · 质地略瑕疵但能还债
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('screener', 'entertainment_only')}
          className="text-left rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-4 hover:border-rose-500 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-rose-700 dark:text-rose-400">娱乐仓警戒 · YTM&gt;10%</span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-rose-600 transition-colors" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {entertainmentCount} <span className="text-xs font-sans font-normal text-slate-500">只</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            强制限额 · 单户最多 500 张
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('guardrail')}
          className="text-left rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-4 hover:border-[#0F4C81] dark:hover:border-sky-500 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">排雷剔除 · 规则⑤</span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F4C81] transition-colors" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {excludedCount} <span className="text-xs font-sans font-normal text-slate-500">只</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            现金流负且萎缩 · 建议回避
          </div>
        </button>
      </section>

      {/* 双列主区域：左列为五条策略拆解与逻辑引擎，右列为当前优先套利候选 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 五条策略解构 */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                五维可转债套利策略拆解
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                将临期刚兑防线、信用溢价分层与负时间价值看涨期权转化为可执行风控规则
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            <div className="py-3.5 first:pt-0">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  01. 中位数水位定价与回撤锚
                </h3>
                <span className="text-xs font-mono tabular-nums text-amber-700 dark:text-amber-400 shrink-0">
                  126.12 vs 105 / 95
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                当前全市场价格中位数处于偏高区域，极端情况下整体仍有约20元回撤空间。因此必须放弃纯情绪追高，用绝对低价（100~110元）构建第一道安全垫。
              </p>
            </div>

            <div className="py-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  02. 临期兑付期对冲杀跌焦虑
                </h3>
                <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                  剩余期限 ≤ 1.0 年
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                可转债有明确到期兑付日与赎回价（通常108~115元）。只要企业还得起债，临期债价格会随时间推移向到期赎回价刚性收敛，显著隔离市场系统性下跌。
              </p>
            </div>

            <div className="py-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  03. 信用分层与 500 张红线铁律
                </h3>
                <span className="text-xs font-mono tabular-nums text-rose-700 dark:text-rose-400 shrink-0">
                  YTM &gt; 10% 限 500 张
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                性价比甜点在“质地略有瑕疵但能还债”的 2%~10% YTM 区间（如通22、江山类）；一旦 YTM 超过 10%（如闻泰、美锦、三房类），意味着违约风险显著定价，严禁大资金重仓，单户最多 500 张娱乐仓。
              </p>
            </div>

            <div className="py-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  04. 集思录漏斗与“负时间价值看涨期权”
                </h3>
                <span className="text-xs font-mono tabular-nums text-[#0F4C81] dark:text-sky-400 shrink-0">
                  0~5% YTM · 双路径博弈
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                集思录（8元周卡）按 YTM 排序锁定 0~5% 正收益、100~110元、1年内临期标的。优先寻找“高溢价+具备下修空间”或“低溢价+下修被净资产封死”两类结构——只要资产负债表能覆盖兑付，相当于倒贴正利息送了一份免费看涨期权。
              </p>
            </div>

            <div className="py-3.5 last:pb-0">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  05. 现金流排雷与“白衣骑士”重资产滤网
                </h3>
                <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                  高波动 · 重资产 · 大营收
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                直接剔除经营明显困难、经营性现金流为负且持续萎缩的企业；优选高波动周期行业、厂房设备具备真实重置价值、营收体量较大且未严重萎缩的标的——行业反弹弹性大，即便遇险也有“白衣骑士”接盘兜底。
              </p>
            </div>
          </div>
        </section>

        {/* 右侧：优先关注套利标的 */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  当前优先套利建议
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  自动按规则④与白衣骑士评分排序，点击查看深度拆解
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('screener', 'all')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C81] dark:text-sky-400 hover:underline whitespace-nowrap"
              >
                全部标的
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {topOpportunities.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                当前转债池暂无符合规则③/④的标的，请导入集思录数据。
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {topOpportunities.map(({ bond, eval: ev }) => (
                  <button
                    key={bond.id}
                    type="button"
                    onClick={() => onSelectBond(bond)}
                    className="w-full text-left py-3.5 first:pt-1 hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {bond.name}
                          </span>
                          <span className="text-xs font-mono tabular-nums text-slate-400">
                            {bond.code}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                          {bond.industry} · 剩余 {bond.remainingYears.toFixed(2)} 年
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                          {bond.price.toFixed(2)}元
                        </div>
                        <div className="text-xs font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                          YTM +{bond.ytm.toFixed(2)}%
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span
                        className={
                          ev.tier === 'core_arbitrage'
                            ? 'font-medium text-emerald-700 dark:text-emerald-400'
                            : 'font-medium text-amber-700 dark:text-amber-400'
                        }
                      >
                        {ev.tier === 'core_arbitrage' ? (
                          <span className="inline-flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            核心套利 · 负时间价值期权
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <TrendingUp className="w-3.5 h-3.5" />
                            性价比博弈 · 建议分散
                          </span>
                        )}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        白衣骑士 {ev.whiteKnightScore}/100
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 底部娱乐仓纪律提醒条 */}
          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              风控提示：当前样本池中有 <strong className="font-mono tabular-nums text-rose-700 dark:text-rose-400">{entertainmentCount}</strong> 只转债到期收益率超过 10%（如闻泰、美锦、三房类），系统已在「排雷建仓」中强制开启单户 500 张上限拦截。
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
