import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  AssetBacking,
  CashFlowTrend,
  ConvertibleBond,
  ENTERTAINMENT_MAX_LOTS_PER_ACCOUNT,
  evaluateBondStrategy,
  IndustryVolatility,
  RevenueScale,
  TaxFeeConfig,
} from '../engine/strategyEngine';

interface BondDetailSheetProps {
  bond: ConvertibleBond | null;
  taxConfig: TaxFeeConfig;
  onUpdateTaxConfig: (next: TaxFeeConfig) => void;
  onClose: () => void;
  onUpdateBond: (updated: ConvertibleBond) => void;
  onDeleteBond: (id: string) => void;
  onAddToPortfolio: (bond: ConvertibleBond, suggestedLots: number) => void;
}

export const BondDetailSheet: React.FC<BondDetailSheetProps> = ({
  bond,
  taxConfig,
  onUpdateTaxConfig,
  onClose,
  onUpdateBond,
  onDeleteBond,
  onAddToPortfolio,
}) => {
  if (!bond) return null;

  const ev = evaluateBondStrategy(bond, taxConfig);
  const tm = ev.taxMetrics;
  const taxPctLabel = `${Math.round(taxConfig.taxRate * 100)}%`;

  const defaultSuggestedLots =
    ev.tier === 'entertainment_cap'
      ? ENTERTAINMENT_MAX_LOTS_PER_ACCOUNT
      : ev.tier === 'fundamental_exclude'
        ? 0
        : ev.tier === 'core_arbitrage'
          ? 1000
          : 500;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full md:w-[540px] max-h-[92vh] md:max-h-full bg-white dark:bg-[#121A26] rounded-t-3xl md:rounded-none md:rounded-l-2xl flex flex-col overflow-hidden shadow-2xl border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* 头部栏：左侧提供原生风格返回上一级按钮 */}
        <div className="px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="返回上一级"
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                {bond.name}
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                {bond.code}
              </span>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {bond.stockName} · {bond.industry} · {bond.rating}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭详情"
            className="hidden md:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 主体可滚动内容 */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          {/* 策略结论 */}
          <div
            className={`rounded-xl p-3.5 border ${
              ev.tier === 'core_arbitrage'
                ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-900'
                : ev.tier === 'credit_sweet_spot'
                  ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-200 dark:border-amber-900'
                  : ev.tier === 'entertainment_cap'
                    ? 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-900'
                    : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                {ev.tier === 'core_arbitrage' ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : ev.tier === 'entertainment_cap' ? (
                  <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                )}
                <span>{ev.tierLabel}</span>
              </div>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                {ev.suggestedPortfolioWeightPct}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {ev.actionSummary}
            </p>
          </div>

          {/* 到期赎回 vs 条件回售 · 税后实际收益精算 */}
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D141F] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                  到期 vs 回售 · 税后实际收益精算
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  含买入佣金 万{taxConfig.commissionBp} · 免印花税 · 税率 {taxPctLabel}
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121A26] p-0.5 text-[11px] shrink-0">
                <button
                  type="button"
                  onClick={() => onUpdateTaxConfig({ ...taxConfig, taxRate: 0.2 })}
                  className={`px-2 py-1 rounded-md font-medium transition-colors ${
                    taxConfig.taxRate >= 0.19
                      ? 'bg-[#0F4C81] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  个人20%税
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateTaxConfig({ ...taxConfig, taxRate: 0 })}
                  className={`px-2 py-1 rounded-md font-medium transition-colors ${
                    taxConfig.taxRate === 0
                      ? 'bg-[#0F4C81] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  免税0%
                </button>
              </div>
            </div>

            {taxConfig.taxRate > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  赎回扣税口径（剩 {tm.remainingDays} 天 · {tm.usesSimpleAnnualization ? '<1年单利年化' : '复利IRR'}）
                </span>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121A26] p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTaxConfig({ ...taxConfig, redemptionTaxMode: 'full_excess' })
                    }
                    className={`px-2 py-0.5 rounded font-medium transition-colors ${
                      tm.redemptionTaxMode === 'full_excess'
                        ? 'bg-[#0F4C81] text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    超100全额扣税(保守)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTaxConfig({ ...taxConfig, redemptionTaxMode: 'last_coupon_only' })
                    }
                    className={`px-2 py-0.5 rounded font-medium transition-colors ${
                      tm.redemptionTaxMode === 'last_coupon_only'
                        ? 'bg-[#0F4C81] text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    仅末年票息扣税
                  </button>
                </div>
              </div>
            )}

            {/* 保底目标税后年化（默认 3.5%）最高买入价测算条 */}
            <div
              className={`rounded-lg border p-3 space-y-2 ${
                tm.isBelowTargetMaturityBuyPrice
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-900'
                  : 'bg-white dark:bg-[#121A26] border-slate-200/80 dark:border-slate-800'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  保底 {tm.targetAfterTaxYtm}% 税后年化 · 最高买入价
                </span>
                <div className="flex items-center gap-1 text-[11px]">
                  {[3, 3.5, 4, 5].map((rate) => {
                    const active = Math.abs(tm.targetAfterTaxYtm - rate) < 0.05;
                    return (
                      <button
                        key={rate}
                        type="button"
                        onClick={() =>
                          onUpdateTaxConfig({ ...taxConfig, targetAfterTaxYtm: rate })
                        }
                        className={`px-1.5 py-0.5 rounded font-mono tabular-nums transition-colors ${
                          active
                            ? 'bg-[#0F4C81] text-white font-semibold'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {rate}%
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="flex items-center justify-between sm:block rounded-md bg-white/80 dark:bg-[#0D141F]/80 px-2.5 py-2 border border-slate-200/60 dark:border-slate-800/80">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    到期保底最高买价
                  </div>
                  <div className="text-right sm:text-left sm:mt-0.5">
                    <span className="text-base font-bold font-mono tabular-nums text-[#0F4C81] dark:text-sky-300">
                      {tm.maxBuyPriceMaturity.toFixed(3)}元
                    </span>
                    <div
                      className={`text-[11px] font-mono tabular-nums ${
                        tm.isBelowTargetMaturityBuyPrice
                          ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {tm.isBelowTargetMaturityBuyPrice
                        ? `现价已达标（便宜 ${Math.max(0, tm.maturityPriceGap).toFixed(2)}元）`
                        : `现价偏贵 ${Math.abs(tm.maturityPriceGap).toFixed(2)}元（需跌 ${Math.abs(tm.maturityPriceGapPct).toFixed(2)}%）`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:block rounded-md bg-white/80 dark:bg-[#0D141F]/80 px-2.5 py-2 border border-slate-200/60 dark:border-slate-800/80">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    回售保底最高买价
                  </div>
                  <div className="text-right sm:text-left sm:mt-0.5">
                    {tm.maxBuyPricePut !== null ? (
                      <>
                        <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                          {tm.maxBuyPricePut.toFixed(3)}元
                        </span>
                        <div
                          className={`text-[11px] font-mono tabular-nums ${
                            tm.isBelowTargetPutBuyPrice
                              ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {tm.isBelowTargetPutBuyPrice
                            ? `回售亦达标（便宜 ${Math.max(0, tm.putPriceGap ?? 0).toFixed(2)}元）`
                            : `现价高于回售买价 ${Math.abs(tm.putPriceGap ?? 0).toFixed(2)}元`}
                        </div>
                      </>
                    ) : (
                      <span className="text-xs text-slate-400">无有条件回售条款</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* 到期赎回实际收益 */}
              <div className="rounded-lg bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-3 space-y-1.5 min-w-0">
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    持有到期赎回
                  </span>
                  <span
                    className={`text-sm font-bold font-mono tabular-nums ${
                      tm.afterTaxYtm > 10
                        ? 'text-rose-600 dark:text-rose-400'
                        : tm.afterTaxYtm > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {tm.afterTaxYtm >= 0 ? '+' : ''}
                    {tm.afterTaxYtm.toFixed(2)}%/年
                  </span>
                </div>

                <div className="space-y-1 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">含佣买入成本</span>
                    <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {tm.effectiveBuyCost.toFixed(3)}元
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">到期赎回价(税前)</span>
                    <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {bond.redemptionPrice.toFixed(2)}元
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">
                      赎回扣税({tm.redemptionTaxBase.toFixed(1)}×{taxPctLabel})
                    </span>
                    <span className="font-mono tabular-nums text-rose-600 dark:text-rose-400">
                      -{tm.redemptionTaxPerBond.toFixed(2)}元
                    </span>
                  </div>
                  {tm.futureCouponsPreTax > 0 && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">期间票息(税后)</span>
                      <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        +{(tm.futureCouponsPreTax - tm.futureCouponsTax).toFixed(2)}元
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">
                      税后总回款
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {tm.netMaturityCashTotal.toFixed(2)}元
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">
                      税后净赚/张
                    </span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        tm.netMaturityProfitPerBond >= 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {tm.netMaturityProfitPerBond >= 0 ? '+' : ''}
                      {tm.netMaturityProfitPerBond.toFixed(2)}元 ({tm.netMaturityReturnPct >= 0 ? '+' : ''}
                      {tm.netMaturityReturnPct.toFixed(2)}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-slate-400">
                    <span>对比：税前YTM({tm.usesSimpleAnnualization ? '单利' : 'IRR'})</span>
                    <span className="font-mono tabular-nums">
                      {tm.preTaxYtm >= 0 ? '+' : ''}
                      {tm.preTaxYtm.toFixed(2)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* 条件回售实际收益 */}
              <div className="rounded-lg bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-3 space-y-1.5 min-w-0">
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    条件回售估算
                  </span>
                  {tm.hasPutClause ? (
                    <span
                      className={`text-sm font-bold font-mono tabular-nums ${
                        tm.netPutProfitPerBond > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {tm.afterTaxPutYtm >= 0 ? '+' : ''}
                      {tm.afterTaxPutYtm.toFixed(2)}%/年
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">无回售条款</span>
                  )}
                </div>

                {!tm.hasPutClause ? (
                  <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 pt-1">
                    该转债无有条件回售条款（多见于银行/券商金融转债），仅适用持有到期赎回或转股博弈。
                  </p>
                ) : (
                  <div className="space-y-1 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">回售窗口状态</span>
                      <span
                        className={`font-medium ${
                          tm.inPutWindow
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {tm.inPutWindow
                          ? '已进入回售期'
                          : `距回售期 ${Math.max(0.1, bond.remainingYears - 2).toFixed(2)}年`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">70%触发价/正股</span>
                      <span
                        className={`font-mono tabular-nums ${
                          tm.isBelowPutTrigger
                            ? 'text-amber-700 dark:text-amber-400 font-semibold'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {tm.putTriggerPrice.toFixed(2)} /{' '}
                        {bond.stockPrice > 0 ? bond.stockPrice.toFixed(2) : '--'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">回售价(100+息)</span>
                      <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {tm.putPreTaxPrice.toFixed(2)}元
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">回售利息扣税</span>
                      <span className="font-mono tabular-nums text-rose-600 dark:text-rose-400">
                        -{tm.putTaxPerBond.toFixed(2)}元
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-slate-600 dark:text-slate-300 font-medium">
                        税后回售到手
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {tm.putAfterTaxPrice.toFixed(2)}元
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-600 dark:text-slate-300 font-medium">
                        税后净赚/张
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          tm.netPutProfitPerBond >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {tm.netPutProfitPerBond >= 0 ? '+' : ''}
                        {tm.netPutProfitPerBond.toFixed(2)}元 ({tm.netPutReturnPct >= 0 ? '+' : ''}
                        {tm.netPutReturnPct.toFixed(2)}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-slate-400">
                      <span>按等待期估算</span>
                      <span className="font-mono tabular-nums">
                        {tm.putYearsEstimate.toFixed(2)}年 · 100元本金免税
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 6 宫格量化数据（移动端 2 列避免挤压溢出，宽屏 3 列） */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3 min-w-0">
              <div className="text-[11px] text-slate-500">转债现价</div>
              <div className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {bond.price.toFixed(3)}元
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {ev.passedRule4Price ? '符合100~110带' : '超出规则④带'}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3 min-w-0">
              <div className="text-[11px] text-slate-500">到期税后YTM</div>
              <div
                className={`mt-1 text-base font-bold font-mono tabular-nums ${
                  tm.afterTaxYtm > 10
                    ? 'text-rose-600 dark:text-rose-400'
                    : tm.afterTaxYtm > 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {tm.afterTaxYtm > 0 ? `+${tm.afterTaxYtm.toFixed(2)}%` : `${tm.afterTaxYtm.toFixed(2)}%`}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                税前 {tm.preTaxYtm.toFixed(2)}% · 扣税{tm.totalMaturityTax.toFixed(2)}元
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3 min-w-0">
              <div className="text-[11px] text-slate-500">剩余年限</div>
              <div className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {bond.remainingYears.toFixed(2)}年
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {bond.expireDate ? `到期 ${bond.expireDate}` : `约 ${Math.round(bond.remainingYears * 365)} 天`}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3 min-w-0">
              <div className="text-[11px] text-slate-500">转股溢价率</div>
              <div className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {bond.premiumRate.toFixed(1)}%
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                正股 {bond.stockPrice > 0 ? `${bond.stockPrice.toFixed(2)}元` : '--'}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3 min-w-0">
              <div className="text-[11px] text-slate-500">转股价 / 净资产</div>
              <div className="mt-1 text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white truncate">
                {bond.convertPrice.toFixed(2)} / {bond.bvps > 0 ? bond.bvps.toFixed(2) : '--'}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {bond.bvps <= 0
                  ? '暂无净资产数据'
                  : ev.downwardRoomPct >= 15
                    ? `下修空间 ${ev.downwardRoomPct.toFixed(0)}%`
                    : '净资产封底'}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3 min-w-0">
              <div className="text-[11px] text-slate-500">白衣骑士分</div>
              <div className="mt-1 text-base font-bold font-mono tabular-nums text-[#0F4C81] dark:text-sky-400">
                {ev.whiteKnightScore}/100
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {ev.isNegativeTimeValueCall ? '负时间价值期权' : '非标准期权'}
              </div>
            </div>
          </div>

          {/* 规则④ 期权结构诊断 */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
              规则④ · 期权博弈路径诊断
            </h3>
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 text-xs space-y-1">
              <div className="font-medium text-slate-800 dark:text-slate-200">
                {ev.optionPathLabel}
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                持有到期税后净收益率：
                <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200 ml-1">
                  {tm.netMaturityReturnPct >= 0 ? '+' : ''}
                  {tm.netMaturityReturnPct.toFixed(2)}%
                </span>
                <span className="ml-1.5 text-[11px] text-slate-400">
                  (税后总回款 {tm.netMaturityCashTotal.toFixed(2)}元)
                </span>
              </div>
            </div>
          </div>

          {/* 利好与风险点 */}
          <div className="space-y-2.5">
            {ev.positiveDrivers.length > 0 && (
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  套利支撑依据
                </h3>
                <ul className="space-y-1.5">
                  {ev.positiveDrivers.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {ev.riskFlags.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <h3 className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                  风控排雷预警
                </h3>
                <ul className="space-y-1.5">
                  {ev.riskFlags.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* 交互式规则⑤核查器 */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                规则⑤ · 财报排雷与白衣骑士核查（自动本地保存）
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                核对最新季报后调整以下选项，刷新实盘行情时会自动保留您的核查结论
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block min-w-0">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  资产负债表偿债能力
                </span>
                <select
                  value={bond.balanceSheetRepayable}
                  onChange={(e) =>
                    onUpdateBond({
                      ...bond,
                      balanceSheetRepayable: e.target.value as ConvertibleBond['balanceSheetRepayable'],
                    })
                  }
                  className="mt-1 w-full min-h-[40px] px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-800 dark:text-slate-100"
                >
                  <option value="strong">充裕（货币资金充足轻松还债）</option>
                  <option value="manageable">可控（努努力还得起钱）</option>
                  <option value="stretched">紧张（依赖下修或再融资）</option>
                  <option value="distressed">困难（存在实质违约风险）</option>
                </select>
              </label>

              <label className="block min-w-0">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  经营性现金流趋势
                </span>
                <select
                  value={bond.cashFlowTrend}
                  onChange={(e) =>
                    onUpdateBond({ ...bond, cashFlowTrend: e.target.value as CashFlowTrend })
                  }
                  className="mt-1 w-full min-h-[40px] px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-800 dark:text-slate-100"
                >
                  <option value="positive_growing">为正且改善（优）</option>
                  <option value="positive_stable">为正且平稳（良）</option>
                  <option value="negative_cyclical">周期低谷暂负（需观察）</option>
                  <option value="negative_shrinking">为负且持续萎缩（排雷剔除）</option>
                </select>
              </label>

              <label className="block min-w-0">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  营收体量与稳定性
                </span>
                <select
                  value={bond.revenueScale}
                  onChange={(e) =>
                    onUpdateBond({ ...bond, revenueScale: e.target.value as RevenueScale })
                  }
                  className="mt-1 w-full min-h-[40px] px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-800 dark:text-slate-100"
                >
                  <option value="large_stable">大营收且未萎缩（白衣骑士偏好）</option>
                  <option value="medium_stable">中等体量平稳</option>
                  <option value="shrinking">营收明显收缩</option>
                  <option value="severe_decline">严重萎缩（排雷）</option>
                </select>
              </label>

              <label className="block min-w-0">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  重资产/设备底价价值
                </span>
                <select
                  value={bond.assetBacking}
                  onChange={(e) =>
                    onUpdateBond({ ...bond, assetBacking: e.target.value as AssetBacking })
                  }
                  className="mt-1 w-full min-h-[40px] px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-800 dark:text-slate-100"
                >
                  <option value="heavy_valuable">重资产/优质设备有底价（可救）</option>
                  <option value="moderate">一般资产支撑</option>
                  <option value="light_or_impaired">轻资产/严重减值（无人接盘）</option>
                </select>
              </label>

              <label className="block sm:col-span-2 min-w-0">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  行业波动率属性
                </span>
                <select
                  value={bond.industryVolatility}
                  onChange={(e) =>
                    onUpdateBond({
                      ...bond,
                      industryVolatility: e.target.value as IndustryVolatility,
                    })
                  }
                  className="mt-1 w-full min-h-[40px] px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-800 dark:text-slate-100"
                >
                  <option value="high_cyclical">高波动周期行业（优选 · 期权弹性最大）</option>
                  <option value="high_tech">高波动科技成长</option>
                  <option value="medium">中等波动制造/消费</option>
                  <option value="low_defensive">低波动公用/大行</option>
                </select>
              </label>
            </div>
          </div>

          {bond.note && (
            <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#0D141F] rounded-xl p-3 border border-slate-200/70 dark:border-slate-800 break-words">
              <span className="font-semibold text-slate-800 dark:text-slate-200">行情说明：</span>
              {bond.note}
            </div>
          )}
        </div>

        {/* 底部固定操作栏 */}
        <div className="px-4 sm:px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#121A26] pb-safe flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => {
              onDeleteBond(bond.id);
              onClose();
            }}
            className="inline-flex items-center gap-1 min-h-[44px] px-3 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl shrink-0"
          >
            <Trash2 className="w-4 h-4" />
            移除
          </button>

          <button
            type="button"
            disabled={ev.tier === 'fundamental_exclude'}
            onClick={() => {
              onAddToPortfolio(bond, defaultSuggestedLots);
              onClose();
            }}
            className={`flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-medium transition-colors truncate ${
              ev.tier === 'fundamental_exclude'
                ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                : 'bg-[#0F4C81] text-white hover:bg-[#0c3d68]'
            }`}
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {ev.tier === 'entertainment_cap'
                ? '按500张上限加入组合'
                : ev.tier === 'fundamental_exclude'
                  ? '规则⑤已排雷（禁建仓）'
                  : '加入仓位风控测算'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
