import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Check,
  ChevronRight,
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ConvertibleBond,
  evaluateBondStrategy,
  ScreenerFilters,
  TaxFeeConfig,
} from '../engine/strategyEngine';
import { ArbitrageMatrixChart } from './ArbitrageMatrixChart';

interface BondScreenerProps {
  bonds: ConvertibleBond[];
  taxConfig: TaxFeeConfig;
  onUpdateTaxConfig: (next: TaxFeeConfig) => void;
  initialPreset?: ScreenerFilters['presetMode'];
  selectedBondId?: string;
  onSelectBond: (bond: ConvertibleBond) => void;
  onOpenAddModal: () => void;
}

const PAGE_SIZE = 30;

export const BondScreener: React.FC<BondScreenerProps> = ({
  bonds,
  taxConfig,
  onUpdateTaxConfig,
  initialPreset = 'rule4_strict',
  selectedBondId,
  onSelectBond,
  onOpenAddModal,
}) => {
  const [filters, setFilters] = useState<ScreenerFilters>({
    presetMode: initialPreset,
    minYtm:
      initialPreset === 'rule4_strict'
        ? 0
        : initialPreset === 'rule3_sweetspot'
          ? 2
          : initialPreset === 'entertainment_only'
            ? 10.01
            : -100,
    maxYtm:
      initialPreset === 'rule4_strict'
        ? 5
        : initialPreset === 'rule3_sweetspot'
          ? 10
          : 200,
    minPrice: initialPreset === 'rule4_strict' ? 100 : 50,
    maxPrice:
      initialPreset === 'rule4_strict' ? 110 : initialPreset === 'rule3_sweetspot' ? 115 : 999,
    maxRemainingYears: initialPreset === 'rule4_strict' ? 1.0 : 7.0,
    excludeBadCashFlow: initialPreset === 'rule4_strict',
    onlyWhiteKnightOrHighVol: false,
    searchQuery: '',
    sortBy: 'ytm_desc',
  });

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [onlyBelowMaxBuyPrice, setOnlyBelowMaxBuyPrice] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const targetFloorYtm = taxConfig.targetAfterTaxYtm ?? 3.5;

  const applyPreset = (mode: ScreenerFilters['presetMode']) => {
    setVisibleCount(PAGE_SIZE);
    if (mode === 'rule4_strict') {
      setFilters((prev) => ({
        ...prev,
        presetMode: mode,
        minYtm: 0,
        maxYtm: 5,
        minPrice: 100,
        maxPrice: 110,
        maxRemainingYears: 1.0,
        excludeBadCashFlow: true,
        sortBy: 'ytm_desc',
      }));
    } else if (mode === 'rule3_sweetspot') {
      setFilters((prev) => ({
        ...prev,
        presetMode: mode,
        minYtm: 2,
        maxYtm: 10,
        minPrice: 80,
        maxPrice: 115,
        maxRemainingYears: 3.0,
        excludeBadCashFlow: true,
        sortBy: 'ytm_desc',
      }));
    } else if (mode === 'entertainment_only') {
      setFilters((prev) => ({
        ...prev,
        presetMode: mode,
        minYtm: 10.01,
        maxYtm: 200,
        minPrice: 50,
        maxPrice: 130,
        maxRemainingYears: 7.0,
        excludeBadCashFlow: false,
        sortBy: 'ytm_desc',
      }));
    } else {
      setFilters((prev) => ({
        ...prev,
        presetMode: 'all',
        minYtm: -100,
        maxYtm: 200,
        minPrice: 50,
        maxPrice: 999,
        maxRemainingYears: 7.0,
        excludeBadCashFlow: false,
        sortBy: 'ytm_desc',
      }));
    }
  };

  const filteredList = useMemo(() => {
    const q = filters.searchQuery.trim().toLowerCase();
    return bonds
      .map((bond) => ({ bond, eval: evaluateBondStrategy(bond, taxConfig) }))
      .filter(({ bond, eval: ev }) => {
        if (q) {
          const hit =
            bond.name.toLowerCase().includes(q) ||
            bond.code.toLowerCase().includes(q) ||
            bond.stockName.toLowerCase().includes(q) ||
            bond.industry.toLowerCase().includes(q);
          if (!hit) return false;
        }
        const netYtm = ev.taxMetrics.afterTaxYtm;
        if (netYtm < filters.minYtm || netYtm > filters.maxYtm) return false;
        if (bond.price < filters.minPrice || bond.price > filters.maxPrice) return false;
        if (bond.remainingYears > filters.maxRemainingYears) return false;
        if (filters.excludeBadCashFlow && bond.cashFlowTrend === 'negative_shrinking') return false;
        if (onlyBelowMaxBuyPrice && !ev.taxMetrics.isBelowTargetMaturityBuyPrice) return false;
        return true;
      })
      .sort((a, b) => {
        switch (filters.sortBy) {
          case 'ytm_desc':
            return b.eval.taxMetrics.afterTaxYtm - a.eval.taxMetrics.afterTaxYtm;
          case 'ytm_asc':
            return a.eval.taxMetrics.afterTaxYtm - b.eval.taxMetrics.afterTaxYtm;
          case 'put_ytm_desc':
            return b.eval.taxMetrics.afterTaxPutYtm - a.eval.taxMetrics.afterTaxPutYtm;
          case 'safety_margin_desc':
            return b.eval.taxMetrics.maturityPriceGapPct - a.eval.taxMetrics.maturityPriceGapPct;
          case 'price_asc':
            return a.bond.price - b.bond.price;
          case 'maturity_asc':
            return a.bond.remainingYears - b.bond.remainingYears;
          case 'white_knight_desc':
            return b.eval.whiteKnightScore - a.eval.whiteKnightScore;
          default:
            return 0;
        }
      });
  }, [bonds, filters, taxConfig, onlyBelowMaxBuyPrice]);

  const displayedList = filteredList.slice(0, visibleCount);

  const tierTextStyle = (tier: ReturnType<typeof evaluateBondStrategy>['tier']) => {
    switch (tier) {
      case 'core_arbitrage':
        return 'text-emerald-700 dark:text-emerald-400 font-semibold';
      case 'credit_sweet_spot':
        return 'text-amber-700 dark:text-amber-400 font-semibold';
      case 'entertainment_cap':
        return 'text-rose-700 dark:text-rose-400 font-semibold';
      case 'fundamental_exclude':
        return 'text-slate-500 dark:text-slate-400 line-through';
      default:
        return 'text-slate-600 dark:text-slate-300';
    }
  };

  return (
    <div className="space-y-4 min-w-0">
      <ArbitrageMatrixChart
        bonds={bonds}
        taxConfig={taxConfig}
        selectedBondId={selectedBondId}
        onSelectBond={onSelectBond}
      />

      {/* 漏斗筛选面板 */}
      <section className="rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-4 space-y-3 overflow-hidden">
        {/* 税费口径快速切换条 */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 dark:text-slate-400">收益口径：</span>
            <button
              type="button"
              onClick={() => onUpdateTaxConfig({ ...taxConfig, taxRate: 0.2 })}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg font-medium transition-colors ${
                taxConfig.taxRate > 0
                  ? 'bg-[#0F4C81] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              个人20%税后
            </button>
            <button
              type="button"
              onClick={() => onUpdateTaxConfig({ ...taxConfig, taxRate: 0 })}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg font-medium transition-colors ${
                taxConfig.taxRate === 0
                  ? 'bg-[#0F4C81] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              免税(0%)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <span>保底年化(%)</span>
              <input
                type="number"
                min="0"
                max="15"
                step="0.5"
                value={targetFloorYtm}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v) && v >= 0 && v <= 20) {
                    onUpdateTaxConfig({ ...taxConfig, targetAfterTaxYtm: v });
                  }
                }}
                className="w-14 min-h-[32px] px-1.5 py-0.5 text-xs font-mono font-semibold tabular-nums text-right rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-[#0F4C81] dark:text-sky-300"
              />
            </label>

            <label className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <span>佣金(万分)</span>
              <input
                type="number"
                min="0"
                max="30"
                step="0.5"
                value={taxConfig.commissionBp}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v) && v >= 0 && v <= 50) {
                    onUpdateTaxConfig({ ...taxConfig, commissionBp: v });
                  }
                }}
                className="w-14 min-h-[32px] px-1.5 py-0.5 text-xs font-mono tabular-nums text-right rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white"
              />
            </label>
          </div>
        </div>

        {/* 4 预设按钮 */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl">
          {[
            { id: 'rule4_strict', label: '规则④核心(税后0~5%)' },
            { id: 'rule3_sweetspot', label: '性价比(税后2~10%)' },
            { id: 'entertainment_only', label: '警戒区(税后>10%)' },
            { id: 'all', label: `全部在市(${bonds.length})` },
          ].map((tab) => {
            const active = filters.presetMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => applyPreset(tab.id as ScreenerFilters['presetMode'])}
                className={`min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors truncate ${
                  active
                    ? 'bg-white dark:bg-[#1B2636] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 搜索框 */}
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.searchQuery}
            onChange={(e) => {
              setVisibleCount(PAGE_SIZE);
              setFilters((p) => ({ ...p, searchQuery: e.target.value }));
            }}
            placeholder="搜索代码、名称或正股（如 通22、江山、希望）"
            className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D141F] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C81]"
          />
        </div>

        {/* 排序 + 过滤 + 参数微调 + 手动录入 */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <div className="relative col-span-2 sm:flex-1 sm:min-w-[180px]">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((p) => ({ ...p, sortBy: e.target.value as ScreenerFilters['sortBy'] }))
              }
              aria-label="排序方式"
              className="w-full min-h-[40px] pl-8 pr-6 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D141F] text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#0F4C81]"
            >
              <option value="ytm_desc">到期税后年化：高 → 低</option>
              <option value="safety_margin_desc">保底买价安全垫：高 → 低</option>
              <option value="put_ytm_desc">回售税后年化：高 → 低</option>
              <option value="ytm_asc">到期税后年化：低 → 高</option>
              <option value="price_asc">转债现价：低 → 高</option>
              <option value="maturity_asc">剩余年限：短 → 长</option>
              <option value="white_knight_desc">白衣骑士分：高 → 低</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setVisibleCount(PAGE_SIZE);
              setOnlyBelowMaxBuyPrice((v) => !v);
            }}
            className={`inline-flex items-center justify-center gap-1 min-h-[40px] px-2.5 py-2 text-xs font-medium rounded-xl border transition-colors truncate ${
              onlyBelowMaxBuyPrice
                ? 'border-[#0F4C81] bg-[#0F4C81]/10 dark:border-sky-400 dark:bg-sky-950/40 text-[#0F4C81] dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {onlyBelowMaxBuyPrice && <Check className="w-3.5 h-3.5 shrink-0" />}
            <span className="truncate">≤{targetFloorYtm}%买价</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setFilters((p) => ({ ...p, excludeBadCashFlow: !p.excludeBadCashFlow }))
            }
            className={`inline-flex items-center justify-center gap-1 min-h-[40px] px-2.5 py-2 text-xs font-medium rounded-xl border transition-colors truncate ${
              filters.excludeBadCashFlow
                ? 'border-emerald-600/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {filters.excludeBadCashFlow && <Check className="w-3.5 h-3.5 shrink-0" />}
            <span className="truncate">过滤排雷</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className={`inline-flex items-center justify-center gap-1 min-h-[40px] px-2.5 py-2 text-xs font-medium rounded-xl border transition-colors truncate ${
              showAdvanced
                ? 'border-[#0F4C81] text-[#0F4C81] dark:border-sky-400 dark:text-sky-400 bg-sky-50/50 dark:bg-sky-950/30'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">参数微调</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center justify-center gap-1 min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-xl bg-[#0F4C81] text-white hover:bg-[#0c3d68] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            手动录入
          </button>
        </div>

        {/* 展开精确数值微调 */}
        {showAdvanced && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <label className="block min-w-0">
              <span className="text-[11px] text-slate-500">最低税后YTM(%)</span>
              <input
                type="number"
                step="0.5"
                value={filters.minYtm}
                onChange={(e) => setFilters((p) => ({ ...p, minYtm: Number(e.target.value) }))}
                className="mt-1 w-full px-2.5 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </label>
            <label className="block min-w-0">
              <span className="text-[11px] text-slate-500">最高税后YTM(%)</span>
              <input
                type="number"
                step="0.5"
                value={filters.maxYtm}
                onChange={(e) => setFilters((p) => ({ ...p, maxYtm: Number(e.target.value) }))}
                className="mt-1 w-full px-2.5 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </label>
            <label className="block min-w-0">
              <span className="text-[11px] text-slate-500">最低现价(元)</span>
              <input
                type="number"
                step="1"
                value={filters.minPrice}
                onChange={(e) => setFilters((p) => ({ ...p, minPrice: Number(e.target.value) }))}
                className="mt-1 w-full px-2.5 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </label>
            <label className="block min-w-0">
              <span className="text-[11px] text-slate-500">最高现价(元)</span>
              <input
                type="number"
                step="1"
                value={filters.maxPrice}
                onChange={(e) => setFilters((p) => ({ ...p, maxPrice: Number(e.target.value) }))}
                className="mt-1 w-full px-2.5 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </label>
            <label className="block col-span-2 sm:col-span-1 min-w-0">
              <span className="text-[11px] text-slate-500">最长剩余(年)</span>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={filters.maxRemainingYears}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, maxRemainingYears: Number(e.target.value) || 1 }))
                }
                className="mt-1 w-full px-2.5 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </label>
          </div>
        )}
      </section>

      {/* 结果列表 */}
      <section className="rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            命中{' '}
            <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
              {filteredList.length}
            </strong>{' '}
            / {bonds.length} 只在市转债
          </span>
          <span className="truncate">
            已扣 {Math.round(taxConfig.taxRate * 100)}% 税 + 万{taxConfig.commissionBp}佣金
          </span>
        </div>

        {filteredList.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              当前税后漏斗条件下暂无匹配转债
            </p>
            <button
              type="button"
              onClick={() => applyPreset('all')}
              className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
            >
              查看全部在市转债
            </button>
          </div>
        ) : (
          <>
            {/* 桌面端高密度表格 */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-[#0E1520]">
                    <th className="py-3 pl-5 pr-3">转债 / 正股</th>
                    <th className="py-3 px-3 text-right">现价 / {targetFloorYtm}%最高买价</th>
                    <th className="py-3 px-3 text-right">到期税后YTM / 税前</th>
                    <th className="py-3 px-3 text-right">回售税后收益</th>
                    <th className="py-3 px-3 text-right">剩余年限</th>
                    <th className="py-3 px-3 text-right">溢价率 / 下修</th>
                    <th className="py-3 pl-3 pr-5">策略定级</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                  {displayedList.map(({ bond, eval: ev }) => {
                    const tm = ev.taxMetrics;
                    return (
                      <tr
                        key={bond.id}
                        onClick={() => onSelectBond(bond)}
                        className={`cursor-pointer transition-colors ${
                          bond.id === selectedBondId
                            ? 'bg-sky-50/70 dark:bg-sky-950/30'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-3.5 pl-5 pr-3">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {bond.name}
                            </span>
                            <span className="text-xs font-mono tabular-nums text-slate-400">
                              {bond.code}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {bond.stockName} · 赎回税 {tm.redemptionTaxPerBond.toFixed(2)}元 · {bond.rating}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                            {bond.price.toFixed(2)}
                          </div>
                          <div
                            className={`text-[11px] font-mono tabular-nums ${
                              tm.isBelowTargetMaturityBuyPrice
                                ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                : 'text-slate-400'
                            }`}
                          >
                            ≤{tm.maxBuyPriceMaturity.toFixed(2)}
                            {tm.isBelowTargetMaturityBuyPrice
                              ? ' 达标'
                              : ` 贵${Math.abs(tm.maturityPriceGap).toFixed(2)}`}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div
                            className={`font-mono tabular-nums font-semibold ${
                              tm.afterTaxYtm > 10
                                ? 'text-rose-700 dark:text-rose-400'
                                : tm.afterTaxYtm > 0
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {tm.afterTaxYtm > 0 ? `+${tm.afterTaxYtm.toFixed(2)}%` : `${tm.afterTaxYtm.toFixed(2)}%`}
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-slate-400">
                            税前 {tm.preTaxYtm > 0 ? `+${tm.preTaxYtm.toFixed(2)}%` : `${tm.preTaxYtm.toFixed(2)}%`}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          {tm.hasPutClause ? (
                            <>
                              <div
                                className={`font-mono tabular-nums text-xs font-medium ${
                                  tm.netPutProfitPerBond > 0
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {tm.netPutReturnPct > 0 ? `+${tm.netPutReturnPct.toFixed(2)}%` : `${tm.netPutReturnPct.toFixed(2)}%`}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {tm.inPutWindow
                                  ? tm.isBelowPutTrigger
                                    ? '已破回售线'
                                    : '回售期内'
                                  : '未进回售期'}
                              </div>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400">无回售</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                          {bond.remainingYears.toFixed(2)}年
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                            {bond.premiumRate.toFixed(1)}%
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-slate-500">
                            下修 {ev.downwardRoomPct > 0 ? `${ev.downwardRoomPct.toFixed(0)}%` : '封底'}
                          </div>
                        </td>
                        <td className="py-3.5 pl-3 pr-5">
                          <div className={`text-xs ${tierTextStyle(ev.tier)}`}>
                            {ev.tier === 'entertainment_cap' && (
                              <AlertTriangle className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />
                            )}
                            {ev.tierLabel}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {ev.suggestedPortfolioWeightPct}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 移动端触控列表行 */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
              {displayedList.map(({ bond, eval: ev }) => {
                const tm = ev.taxMetrics;
                return (
                  <button
                    key={bond.id}
                    type="button"
                    onClick={() => onSelectBond(bond)}
                    className="w-full text-left px-4 py-3.5 active:bg-slate-50 dark:active:bg-slate-800/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {bond.name}
                          </span>
                          <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                            {bond.code}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                          {bond.stockName} · 剩{bond.remainingYears.toFixed(2)}年 · 税前
                          {tm.preTaxYtm.toFixed(1)}%
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                          {bond.price.toFixed(2)}元
                        </div>
                        <div
                          className={`text-xs font-mono tabular-nums font-semibold ${
                            tm.afterTaxYtm > 10
                              ? 'text-rose-700 dark:text-rose-400'
                              : tm.afterTaxYtm > 0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-500'
                          }`}
                        >
                          税后 {tm.afterTaxYtm > 0 ? `+${tm.afterTaxYtm.toFixed(2)}%` : `${tm.afterTaxYtm.toFixed(2)}%`}
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                      <span className={`truncate ${tierTextStyle(ev.tier)}`}>{ev.tierLabel}</span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <span
                          className={`font-mono tabular-nums ${
                            tm.isBelowTargetMaturityBuyPrice
                              ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {targetFloorYtm}%买价≤{tm.maxBuyPriceMaturity.toFixed(2)}元
                        </span>
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {visibleCount < filteredList.length && (
              <div className="p-4 border-t border-slate-100 dark:border-slate-800 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="min-h-[42px] px-5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  加载更多（剩余 {filteredList.length - visibleCount} 只）
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};
