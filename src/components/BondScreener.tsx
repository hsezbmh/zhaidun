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
} from '../engine/strategyEngine';
import { ArbitrageMatrixChart } from './ArbitrageMatrixChart';

interface BondScreenerProps {
  bonds: ConvertibleBond[];
  initialPreset?: ScreenerFilters['presetMode'];
  selectedBondId?: string;
  onSelectBond: (bond: ConvertibleBond) => void;
  onOpenAddModal: () => void;
}

export const BondScreener: React.FC<BondScreenerProps> = ({
  bonds,
  initialPreset = 'all',
  selectedBondId,
  onSelectBond,
  onOpenAddModal,
}) => {
  const [filters, setFilters] = useState<ScreenerFilters>({
    presetMode: initialPreset,
    minYtm: initialPreset === 'rule4_strict' ? 0 : initialPreset === 'rule3_sweetspot' ? 2 : -10,
    maxYtm: initialPreset === 'rule4_strict' ? 5 : initialPreset === 'rule3_sweetspot' ? 10 : 30,
    minPrice: initialPreset === 'rule4_strict' ? 100 : 70,
    maxPrice: initialPreset === 'rule4_strict' ? 110 : 150,
    maxRemainingYears: initialPreset === 'rule4_strict' ? 1.0 : 6.0,
    excludeBadCashFlow: initialPreset === 'rule4_strict',
    onlyWhiteKnightOrHighVol: false,
    searchQuery: '',
    sortBy: 'ytm_desc',
  });

  const [showAdvanced, setShowAdvanced] = useState(false);

  const applyPreset = (mode: ScreenerFilters['presetMode']) => {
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
        onlyWhiteKnightOrHighVol: false,
        sortBy: 'ytm_desc',
      }));
    } else if (mode === 'rule3_sweetspot') {
      setFilters((prev) => ({
        ...prev,
        presetMode: mode,
        minYtm: 2,
        maxYtm: 10,
        minPrice: 95,
        maxPrice: 115,
        maxRemainingYears: 2.0,
        excludeBadCashFlow: true,
        onlyWhiteKnightOrHighVol: false,
        sortBy: 'ytm_desc',
      }));
    } else if (mode === 'entertainment_only') {
      setFilters((prev) => ({
        ...prev,
        presetMode: mode,
        minYtm: 10.01,
        maxYtm: 50,
        minPrice: 60,
        maxPrice: 120,
        maxRemainingYears: 6.0,
        excludeBadCashFlow: false,
        onlyWhiteKnightOrHighVol: false,
        sortBy: 'ytm_desc',
      }));
    } else {
      setFilters((prev) => ({
        ...prev,
        presetMode: 'all',
        minYtm: -10,
        maxYtm: 50,
        minPrice: 60,
        maxPrice: 200,
        maxRemainingYears: 6.0,
        excludeBadCashFlow: false,
        onlyWhiteKnightOrHighVol: false,
        sortBy: 'ytm_desc',
      }));
    }
  };

  const filteredList = useMemo(() => {
    const q = filters.searchQuery.trim().toLowerCase();
    return bonds
      .map((bond) => ({ bond, eval: evaluateBondStrategy(bond) }))
      .filter(({ bond, eval: ev }) => {
        if (q) {
          const hit =
            bond.name.toLowerCase().includes(q) ||
            bond.code.toLowerCase().includes(q) ||
            bond.stockName.toLowerCase().includes(q) ||
            bond.industry.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (bond.ytm < filters.minYtm || bond.ytm > filters.maxYtm) return false;
        if (bond.price < filters.minPrice || bond.price > filters.maxPrice) return false;
        if (bond.remainingYears > filters.maxRemainingYears) return false;
        if (filters.excludeBadCashFlow && bond.cashFlowTrend === 'negative_shrinking') return false;
        if (filters.onlyWhiteKnightOrHighVol && ev.whiteKnightScore < 65) return false;
        return true;
      })
      .sort((a, b) => {
        switch (filters.sortBy) {
          case 'ytm_desc':
            return b.bond.ytm - a.bond.ytm;
          case 'ytm_asc':
            return a.bond.ytm - b.bond.ytm;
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
  }, [bonds, filters]);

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
    <div className="space-y-5">
      {/* 顶部交互散点矩阵图 */}
      <ArbitrageMatrixChart
        bonds={bonds}
        selectedBondId={selectedBondId}
        onSelectBond={onSelectBond}
      />

      {/* 集思录漏斗筛选栏 */}
      <section className="rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* 策略预设分段切换按钮 */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl overflow-x-auto">
            {[
              { id: 'all', label: '全部标的' },
              { id: 'rule4_strict', label: '规则④核心 (0~5%)' },
              { id: 'rule3_sweetspot', label: '性价比 (2~10%)' },
              { id: 'entertainment_only', label: '警戒区 (>10%)' },
            ].map((tab) => {
              const active = filters.presetMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => applyPreset(tab.id as ScreenerFilters['presetMode'])}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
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

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                showAdvanced
                  ? 'border-[#0F4C81] text-[#0F4C81] dark:border-sky-400 dark:text-sky-400 bg-sky-50/50 dark:bg-sky-950/30'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              自定义参数
            </button>

            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-xl bg-[#0F4C81] text-white hover:bg-[#0c3d68] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              新增转债
            </button>
          </div>
        </div>

        {/* 搜索 + 排序 + 规则⑤排雷开关 */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.searchQuery}
              onChange={(e) => setFilters((p) => ({ ...p, searchQuery: e.target.value }))}
              placeholder="搜索转债名称、代码、正股或行业（如 通22、光伏）"
              className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D141F] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C81]"
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={filters.sortBy}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, sortBy: e.target.value as ScreenerFilters['sortBy'] }))
                }
                aria-label="排序方式"
                className="min-h-[42px] pl-8 pr-8 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D141F] text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#0F4C81]"
              >
                <option value="ytm_desc">按到期收益率：高 → 低</option>
                <option value="ytm_asc">按到期收益率：低 → 高</option>
                <option value="price_asc">按转债现价：低 → 高</option>
                <option value="maturity_asc">按剩余年限：短 → 长</option>
                <option value="white_knight_desc">按白衣骑士评分：高 → 低</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() =>
                setFilters((p) => ({ ...p, excludeBadCashFlow: !p.excludeBadCashFlow }))
              }
              className={`inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                filters.excludeBadCashFlow
                  ? 'border-emerald-600/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {filters.excludeBadCashFlow && <Check className="w-3.5 h-3.5" />}
              过滤负萎缩现金流
            </button>
          </div>
        </div>

        {/* 可展开的精确数值漏斗微调 */}
        {showAdvanced && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-5 gap-3">
            <label className="block">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">最低 YTM (%)</span>
              <input
                type="number"
                step="0.5"
                value={filters.minYtm}
                onChange={(e) => setFilters((p) => ({ ...p, minYtm: Number(e.target.value) }))}
                className="mt-1 w-full px-2.5 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">最高 YTM (%)</span>
              <input
                type="number"
                step="0.5"
                value={filters.maxYtm}
                onChange={(e) => setFilters((p) => ({ ...p, maxYtm: Number(e.target.value) }))}
                className="mt-1 w-full px-2.5 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">最低现价 (元)</span>
              <input
                type="number"
                step="1"
                value={filters.minPrice}
                onChange={(e) => setFilters((p) => ({ ...p, minPrice: Number(e.target.value) }))}
                className="mt-1 w-full px-2.5 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">最高现价 (元)</span>
              <input
                type="number"
                step="1"
                value={filters.maxPrice}
                onChange={(e) => setFilters((p) => ({ ...p, maxPrice: Number(e.target.value) }))}
                className="mt-1 w-full px-2.5 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </label>
            <label className="block col-span-2 sm:col-span-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">最长剩余年限 (年)</span>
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

      {/* 结果列表：移动端大触控行 + 桌面端高密度固收表格 */}
      <section className="rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            筛选结果 <strong className="font-mono tabular-nums text-slate-900 dark:text-white">{filteredList.length}</strong> / {bonds.length} 只转债
          </span>
          <span>点击任一行查看下修空间与排雷清单</span>
        </div>

        {filteredList.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              当前筛选条件下暂无匹配转债
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              您可以放宽剩余年限/价格阈值，或切换至「全部标的」查看完整样本池。
            </p>
            <button
              type="button"
              onClick={() => applyPreset('all')}
              className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
            >
              显示全部标的
            </button>
          </div>
        ) : (
          <>
            {/* 桌面端数据表 */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-[#0E1520]">
                    <th className="py-3 pl-5 pr-3">转债 / 行业</th>
                    <th className="py-3 px-3 text-right">现价(元)</th>
                    <th className="py-3 px-3 text-right">到期收益率</th>
                    <th className="py-3 px-3 text-right">剩余年限</th>
                    <th className="py-3 px-3 text-right">溢价率 / 下修空间</th>
                    <th className="py-3 px-3 text-right">白衣骑士分</th>
                    <th className="py-3 pl-3 pr-5">策略定级与仓位建议</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                  {filteredList.map(({ bond, eval: ev }) => {
                    const isSelected = bond.id === selectedBondId;
                    return (
                      <tr
                        key={bond.id}
                        onClick={() => onSelectBond(bond)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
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
                            {bond.industry} · 规模 {bond.remainingSizeYi.toFixed(1)}亿 · {bond.rating}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {bond.price.toFixed(2)}
                        </td>
                        <td
                          className={`py-3.5 px-3 text-right font-mono tabular-nums font-semibold ${
                            bond.ytm > 10
                              ? 'text-rose-700 dark:text-rose-400'
                              : bond.ytm > 0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {bond.ytm > 0 ? `+${bond.ytm.toFixed(2)}%` : `${bond.ytm.toFixed(2)}%`}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                          {bond.remainingYears.toFixed(2)}年
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                            {bond.premiumRate.toFixed(1)}%
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            下修 {ev.downwardRoomPct > 0 ? `${ev.downwardRoomPct.toFixed(0)}%` : '被净资产封死'}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums font-medium text-slate-700 dark:text-slate-200">
                          {ev.whiteKnightScore}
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
              {filteredList.map(({ bond, eval: ev }) => (
                <button
                  key={bond.id}
                  type="button"
                  onClick={() => onSelectBond(bond)}
                  className="w-full text-left p-4 active:bg-slate-50 dark:active:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {bond.name}
                        </span>
                        <span className="text-xs font-mono tabular-nums text-slate-400">
                          {bond.code}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                        {bond.industry} · 剩 {bond.remainingYears.toFixed(2)} 年 · 溢价 {bond.premiumRate.toFixed(1)}%
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                        {bond.price.toFixed(2)}元
                      </div>
                      <div
                        className={`text-xs font-mono tabular-nums font-semibold ${
                          bond.ytm > 10
                            ? 'text-rose-700 dark:text-rose-400'
                            : bond.ytm > 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-500'
                        }`}
                      >
                        YTM {bond.ytm > 0 ? `+${bond.ytm.toFixed(2)}%` : `${bond.ytm.toFixed(2)}%`}
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className={tierTextStyle(ev.tier)}>{ev.tierLabel}</span>
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        白衣骑士 {ev.whiteKnightScore}
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
};
