import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Edit3,
  RefreshCw,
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
  TaxFeeConfig,
} from '../engine/strategyEngine';
import { SyncMeta } from '../hooks/useBondStore';

interface MarketOverviewProps {
  market: MarketContext;
  taxConfig: TaxFeeConfig;
  onUpdateMarket: (next: MarketContext) => void;
  bonds: ConvertibleBond[];
  syncMeta: SyncMeta | null;
  isSyncing: boolean;
  syncError: string | null;
  onRefreshLive: () => void;
  onNavigateTab: (
    tab: 'overview' | 'screener' | 'guardrail' | 'deploy',
    preset?: 'rule4_strict' | 'rule3_sweetspot' | 'entertainment_only' | 'all'
  ) => void;
  onSelectBond: (bond: ConvertibleBond) => void;
}

export const MarketOverview: React.FC<MarketOverviewProps> = ({
  market,
  taxConfig,
  onUpdateMarket,
  bonds,
  syncMeta,
  isSyncing,
  syncError,
  onRefreshLive,
  onNavigateTab,
  onSelectBond,
}) => {
  const [editingMedian, setEditingMedian] = useState(false);
  const [medianInput, setMedianInput] = useState(String(market.currentMedianPrice));

  const pos = evaluateMarketPosition(market);

  const evaluated = bonds.map((bond) => ({
    bond,
    eval: evaluateBondStrategy(bond, taxConfig),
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
      return b.eval.taxMetrics.afterTaxYtm - a.eval.taxMetrics.afterTaxYtm;
    })
    .slice(0, 5);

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

  // 水位尺比例坐标（范围 90 ~ 140 元），标签位置限制在 [10%, 90%] 内防止小屏边缘溢出
  const scaleMin = 90;
  const scaleMax = 140;
  const toPct = (v: number) => Math.min(100, Math.max(0, ((v - scaleMin) / (scaleMax - scaleMin)) * 100));
  const clampLabel = (pct: number) => Math.min(88, Math.max(12, pct));

  const histPct = toPct(market.historicalLowMedian);
  const y2024Pct = toPct(market.year2024BottomMedian);
  const currPct = toPct(market.currentMedianPrice);

  return (
    <div className="space-y-5 min-w-0">
      {/* 实时行情同步条 */}
      <section className="rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="min-w-0 flex-1">
          {isSyncing ? (
            <span className="text-[#0F4C81] dark:text-sky-400 font-medium">
              正在拉取全市场在市可转债实时行情（东方财富 · 同花顺 · 腾讯 · 集思录）...
            </span>
          ) : syncError ? (
            <span className="text-rose-700 dark:text-rose-400">
              实时同步异常：{syncError}
            </span>
          ) : syncMeta ? (
            <span className="text-slate-600 dark:text-slate-300 break-words">
              实时行情已同步 · 在市{' '}
              <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                {syncMeta.activeCount}
              </strong>{' '}
              只 · 更新于 <span className="font-mono tabular-nums">{syncMeta.fetchedAt}</span>
            </span>
          ) : (
            <span className="text-slate-500">准备拉取全市场实时行情...</span>
          )}
        </div>

        <button
          type="button"
          onClick={onRefreshLive}
          disabled={isSyncing}
          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 shrink-0 whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          刷新行情
        </button>
      </section>

      {/* 核心水位看板 — 策略①与② */}
      <section className="rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="space-y-3 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>全市场转债中位数</span>
              <span aria-hidden="true">·</span>
              <span>策略第 ①② 条</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{market.updatedDate}</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-2.5">
              {editingMedian ? (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    step="0.001"
                    value={medianInput}
                    onChange={(e) => setMedianInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveMedian()}
                    aria-label="当前转债价格中位数"
                    className="w-28 px-3 py-1.5 text-lg font-mono font-bold tabular-nums rounded-lg border border-[#0F4C81] bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleSaveMedian}
                    className="min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg bg-[#0F4C81] text-white"
                  >
                    保存
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMedianInput(String(market.currentMedianPrice));
                      setEditingMedian(false);
                    }}
                    className="min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <>
                  <h1 className="text-3xl sm:text-4xl font-bold tracking-tight font-mono tabular-nums text-slate-900 dark:text-white">
                    {market.currentMedianPrice.toFixed(3)}
                    <span className="text-sm font-sans font-medium text-slate-500 dark:text-slate-400 ml-1">
                      元
                    </span>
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
                    className="inline-flex items-center gap-1 min-h-[34px] px-2 py-1 text-xs font-medium text-[#0F4C81] dark:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    微调
                  </button>
                  {Math.abs(market.currentMedianPrice - DEFAULT_MARKET_CONTEXT.currentMedianPrice) >
                    0.5 && (
                    <button
                      type="button"
                      onClick={onRefreshLive}
                      className="inline-flex items-center gap-1 min-h-[34px] px-2 py-1 text-xs text-slate-500"
                    >
                      <RotateCcw className="w-3 h-3" />
                      同步实盘
                    </button>
                  )}
                </>
              )}
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {pos.regimeAdvice}
            </p>
          </div>

          {/* 右侧回调缓冲 */}
          <div className="grid grid-cols-2 gap-3 lg:w-72 shrink-0">
            <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">距24年大底(105)</div>
              <div className="mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400">
                -{pos.dropTo2024Bottom.toFixed(2)}元
              </div>
              <div className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500">
                回撤 {pos.dropTo2024Pct.toFixed(1)}%
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">距历史极值(95)</div>
              <div className="mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-rose-700 dark:text-rose-400">
                -{pos.dropToHistoricalLow.toFixed(2)}元
              </div>
              <div className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500">
                极端 {pos.dropToHistPct.toFixed(1)}%
              </div>
            </div>
          </div>
        </div>

        {/* 价格中位数标尺（严格边界约束，零溢出） */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-3 gap-2">
            <span>中位数水位标尺 (90~140元)</span>
            <span className="font-mono tabular-nums shrink-0">极端下跌空间 ≈ 20元+</span>
          </div>

          <div className="relative h-12 select-none px-1">
            <div className="absolute top-3.5 left-1 right-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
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

            <div
              style={{ left: `${clampLabel(histPct)}%` }}
              className="absolute top-2 -translate-x-1/2 flex flex-col items-center"
            >
              <div className="w-0.5 h-5 bg-emerald-700 dark:bg-emerald-400" />
              <span className="mt-1 text-[10px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                95底
              </span>
            </div>

            <div
              style={{ left: `${clampLabel(y2024Pct)}%` }}
              className="absolute top-2 -translate-x-1/2 flex flex-col items-center"
            >
              <div className="w-0.5 h-5 bg-slate-600 dark:bg-slate-300" />
              <span className="mt-1 text-[10px] font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                105(24年)
              </span>
            </div>

            <div
              style={{ left: `${clampLabel(currPct)}%` }}
              className="absolute top-0.5 -translate-x-1/2 flex flex-col items-center"
            >
              <div className="w-4 h-4 rounded-full bg-[#0F4C81] dark:bg-sky-400 border-2 border-white dark:border-[#121A26] shadow-sm" />
              <span className="mt-2.5 text-[10px] font-semibold font-mono tabular-nums text-[#0F4C81] dark:text-sky-300 whitespace-nowrap">
                现 {market.currentMedianPrice.toFixed(1)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 策略池分布（4格卡片） */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('screener', 'rule4_strict')}
          className="text-left rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 hover:border-[#0F4C81] dark:hover:border-sky-500 transition-colors min-w-0"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 truncate">
              核心套利 · 规则④
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {coreCount} <span className="text-xs font-sans font-normal text-slate-500">只</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            0~5% YTM · 100~110元
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('screener', 'rule3_sweetspot')}
          className="text-left rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 hover:border-[#0F4C81] dark:hover:border-sky-500 transition-colors min-w-0"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs font-medium text-amber-700 dark:text-amber-400 truncate">
              高性价比 · 规则③
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {sweetSpotCount} <span className="text-xs font-sans font-normal text-slate-500">只</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            2~10% YTM · 分散博弈
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('screener', 'entertainment_only')}
          className="text-left rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 hover:border-rose-500 transition-colors min-w-0"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs font-medium text-rose-700 dark:text-rose-400 truncate">
              警戒区 · YTM&gt;10%
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {entertainmentCount}{' '}
            <span className="text-xs font-sans font-normal text-slate-500">只</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            单户严格 ≤ 500 张
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('guardrail')}
          className="text-left rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 hover:border-[#0F4C81] dark:hover:border-sky-500 transition-colors min-w-0"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
              排雷剔除 · 规则⑤
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {excludedCount} <span className="text-xs font-sans font-normal text-slate-500">只</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            建议直接回避
          </div>
        </button>
      </section>

      {/* 双列主体：实时优先推荐 + 五维策略拆解 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 实时优先关注标的（移动端放前面方便一眼看实盘机会） */}
        <section className="lg:col-span-5 lg:order-2 min-w-0 rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 flex flex-col justify-between">
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  实时套利优先候选
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  全部来自实时在市行情，点击展开下修空间与排雷核查
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('screener', 'all')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C81] dark:text-sky-400 whitespace-nowrap shrink-0"
              >
                全部
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {isSyncing && bonds.length === 0 ? (
              <div className="space-y-3 py-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse"
                  />
                ))}
              </div>
            ) : topOpportunities.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                暂无符合条件的实时标的，请点击上方「刷新行情」。
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {topOpportunities.map(({ bond, eval: ev }) => (
                  <button
                    key={bond.id}
                    type="button"
                    onClick={() => onSelectBond(bond)}
                    className="w-full text-left py-3 first:pt-1 active:bg-slate-50 dark:active:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {bond.name}
                          </span>
                          <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                            {bond.code}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                          {bond.stockName} · 剩 {bond.remainingYears.toFixed(2)} 年 · 溢价{' '}
                          {bond.premiumRate.toFixed(1)}%
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                          {bond.price.toFixed(2)}元
                        </div>
                        <div className="text-xs font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                          税后 {ev.taxMetrics.afterTaxYtm >= 0 ? '+' : ''}
                          {ev.taxMetrics.afterTaxYtm.toFixed(2)}%
                        </div>
                      </div>
                    </div>

                    <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                      <span
                        className={
                          ev.tier === 'core_arbitrage'
                            ? 'font-medium text-emerald-700 dark:text-emerald-400 truncate'
                            : 'font-medium text-amber-700 dark:text-amber-400 truncate'
                        }
                      >
                        {ev.tier === 'core_arbitrage' ? (
                          <span className="inline-flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                            规则④核心 · 负时间价值期权
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                            规则③性价比博弈
                          </span>
                        )}
                      </span>
                      <span className="font-mono tabular-nums shrink-0 text-[11px]">
                        <span
                          className={
                            ev.taxMetrics.isBelowTargetMaturityBuyPrice
                              ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                              : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {ev.taxMetrics.targetAfterTaxYtm}%买价≤
                          {ev.taxMetrics.maxBuyPriceMaturity.toFixed(2)}元
                        </span>
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              当前实时行情中有{' '}
              <strong className="font-mono tabular-nums text-rose-700 dark:text-rose-400">
                {entertainmentCount}
              </strong>{' '}
              只转债 YTM &gt; 10%（高违约定价区），系统已锁定单户上限 500 张。
            </p>
          </div>
        </section>

        {/* 五维策略拆解 */}
        <section className="lg:col-span-7 lg:order-1 min-w-0 rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            五维可转债套利策略拆解
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            临期刚兑防线 + 负时间价值看涨期权 + 白衣骑士重资产排雷
          </p>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {[
              {
                title: '01. 中位数水位与回撤锚',
                tag: `现 ${market.currentMedianPrice.toFixed(1)} vs 105/95`,
                tagClass: 'text-amber-700 dark:text-amber-400',
                desc: '当前中位数距离24年大底(105)与历史极值底(95)仍有约20元以上空间，严守100~110元低价防御带，回避高价双高转债。',
              },
              {
                title: '02. 临期兑付时间保护',
                tag: '剩余期限 ≤ 1.0年',
                tagClass: 'text-emerald-700 dark:text-emerald-400',
                desc: '只要发行人资产负债表还得起债，临期债将向到期赎回价（108~118元）刚性收敛，对冲全市场杀跌焦虑。',
              },
              {
                title: '03. 信用分层与500张红线',
                tag: 'YTM > 10% 限500张',
                tagClass: 'text-rose-700 dark:text-rose-400',
                desc: '2~10% YTM 为瑕疵可还债性价比甜点；超过10%即隐含违约风险定价（如闻泰、美锦、三房类），绝不重仓，单户最多500张娱乐。',
              },
              {
                title: '04. 负时间价值看涨期权',
                tag: '0~5% YTM · 双路径',
                tagClass: 'text-[#0F4C81] dark:text-sky-400',
                desc: '在100~110元、1年内、0~5%正收益标的中，优选“高溢价有下修空间”或“低溢价净资产封底”结构，用正收益换免费看涨期权。',
              },
              {
                title: '05. 排雷与白衣骑士滤网',
                tag: '高波动 · 重资产',
                tagClass: 'text-emerald-700 dark:text-emerald-400',
                desc: '避开经营性现金流为负且持续萎缩的企业；优选高波动周期行业、设备资产有真实底价、营收较大未萎缩的白衣骑士标的。',
              },
            ].map((item) => (
              <div key={item.title} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <span className={`text-xs font-mono tabular-nums ${item.tagClass}`}>
                    {item.tag}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
