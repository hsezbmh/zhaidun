import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  ConvertibleBond,
  ENTERTAINMENT_MAX_LOTS_PER_ACCOUNT,
  evaluateBondStrategy,
  PositionPlanItem,
} from '../engine/strategyEngine';

interface PositionGuardrailProps {
  bonds: ConvertibleBond[];
  positions: PositionPlanItem[];
  totalCapitalWan: number;
  onChangeTotalCapitalWan: (wan: number) => void;
  onUpdatePosition: (bondId: string, lots: number, accounts: number) => void;
  onSelectBond: (bond: ConvertibleBond) => void;
}

export const PositionGuardrail: React.FC<PositionGuardrailProps> = ({
  bonds,
  positions,
  totalCapitalWan,
  onChangeTotalCapitalWan,
  onUpdatePosition,
  onSelectBond,
}) => {
  const [selectedAddBondId, setSelectedAddBondId] = useState<string>('');

  const bondMap = useMemo(() => {
    const map = new Map<string, ConvertibleBond>();
    bonds.forEach((b) => map.set(b.id, b));
    return map;
  }, [bonds]);

  const rows = useMemo(() => {
    return positions
      .map((item) => {
        const bond = bondMap.get(item.bondId);
        if (!bond) return null;
        const ev = evaluateBondStrategy(bond);
        const marketValueWan = (item.lots * bond.price) / 10000;
        const lotsPerAccount = item.lots / Math.max(1, item.accounts);
        const violatesEntertainmentCap =
          bond.ytm > 10 && lotsPerAccount > ENTERTAINMENT_MAX_LOTS_PER_ACCOUNT;
        const violatesFundamentalRule = ev.tier === 'fundamental_exclude';
        const weightPct = totalCapitalWan > 0 ? (marketValueWan / totalCapitalWan) * 100 : 0;
        return {
          item,
          bond,
          ev,
          marketValueWan,
          lotsPerAccount,
          violatesEntertainmentCap,
          violatesFundamentalRule,
          weightPct,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);
  }, [positions, bondMap, totalCapitalWan]);

  const summary = useMemo(() => {
    const totalAllocatedWan = rows.reduce((acc, r) => acc + r.marketValueWan, 0);
    const weightedYtm =
      totalAllocatedWan > 0
        ? rows.reduce((acc, r) => acc + r.marketValueWan * r.bond.ytm, 0) / totalAllocatedWan
        : 0;
    const weightedYears =
      totalAllocatedWan > 0
        ? rows.reduce((acc, r) => acc + r.marketValueWan * r.bond.remainingYears, 0) /
          totalAllocatedWan
        : 0;
    const annualExpectedYieldWan = (totalAllocatedWan * weightedYtm) / 100;
    const highRiskValueWan = rows
      .filter((r) => r.bond.ytm > 10)
      .reduce((acc, r) => acc + r.marketValueWan, 0);
    const violationCount = rows.filter(
      (r) => r.violatesEntertainmentCap || r.violatesFundamentalRule
    ).length;

    return {
      totalAllocatedWan,
      positionRatioPct: totalCapitalWan > 0 ? (totalAllocatedWan / totalCapitalWan) * 100 : 0,
      weightedYtm,
      weightedYears,
      annualExpectedYieldWan,
      highRiskRatioPct: totalCapitalWan > 0 ? (highRiskValueWan / totalCapitalWan) * 100 : 0,
      violationCount,
    };
  }, [rows, totalCapitalWan]);

  // 优先展示正收益率标的前 80 只供下拉选择，避免超长下拉卡顿
  const availableToAdd = useMemo(() => {
    return bonds
      .filter((b) => !positions.some((p) => p.bondId === b.id))
      .sort((a, b) => b.ytm - a.ytm)
      .slice(0, 80);
  }, [bonds, positions]);

  const handleAddBond = () => {
    const targetId = selectedAddBondId || availableToAdd[0]?.id;
    if (!targetId) return;
    const bond = bondMap.get(targetId);
    if (!bond) return;
    const initialLots = bond.ytm > 10 ? ENTERTAINMENT_MAX_LOTS_PER_ACCOUNT : 500;
    onUpdatePosition(targetId, initialLots, 1);
    setSelectedAddBondId('');
  };

  return (
    <div className="space-y-5 min-w-0">
      {/* 资金规模与组合风控总览 */}
      <section className="rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              仓位红线与娱乐仓风控测算
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              自动校验规则③（YTM&gt;10% 单户强制 ≤ 500 张）与规则⑤排雷红线
            </p>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <label className="text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
              计划总资金(万元)
            </label>
            <input
              type="number"
              min="5"
              step="10"
              value={totalCapitalWan}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v) && v > 0) onChangeTotalCapitalWan(v);
              }}
              className="w-24 min-h-[40px] px-2.5 py-1.5 text-sm font-mono font-bold tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white text-right focus:outline-none focus:border-[#0F4C81]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3 min-w-0">
            <div className="text-[11px] text-slate-500">已规划市值</div>
            <div className="mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white truncate">
              {summary.totalAllocatedWan.toFixed(2)}万
            </div>
            <div className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500">
              占比 {summary.positionRatioPct.toFixed(1)}%
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3 min-w-0">
            <div className="text-[11px] text-slate-500">组合加权 YTM</div>
            <div className="mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 truncate">
              {summary.weightedYtm >= 0 ? '+' : ''}
              {summary.weightedYtm.toFixed(2)}%
            </div>
            <div className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500 truncate">
              年化 ≈ {summary.annualExpectedYieldWan.toFixed(2)}万
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3 min-w-0">
            <div className="text-[11px] text-slate-500">加权剩余久期</div>
            <div className="mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {summary.weightedYears.toFixed(2)}年
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 truncate">
              {summary.weightedYears <= 1.05 ? '临期保护强' : '建议≤1年临期'}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3 min-w-0">
            <div className="text-[11px] text-slate-500">红线风控状态</div>
            <div
              className={`mt-1 text-lg sm:text-xl font-bold truncate ${
                summary.violationCount > 0
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {summary.violationCount > 0 ? `${summary.violationCount}项超限` : '全部合规'}
            </div>
            <div className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500 truncate">
              高危仓 {summary.highRiskRatioPct.toFixed(1)}%
            </div>
          </div>
        </div>
      </section>

      {/* 添加在市转债到建仓清单（严格限制宽度防 select 撑破屏幕） */}
      {availableToAdd.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 overflow-hidden">
          <div className="flex-1 min-w-0">
            <select
              value={selectedAddBondId || availableToAdd[0]?.id || ''}
              onChange={(e) => setSelectedAddBondId(e.target.value)}
              aria-label="选择要加入组合测算的转债"
              className="w-full max-w-full min-h-[42px] px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-800 dark:text-slate-100 truncate"
            >
              {availableToAdd.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}({b.code}) {b.price.toFixed(2)}元 · YTM {b.ytm.toFixed(1)}%
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={handleAddBond}
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 text-xs font-medium rounded-xl bg-[#0F4C81] text-white hover:bg-[#0c3d68] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            加入测算
          </button>
        </section>
      )}

      {/* 持仓明细与逐条风控拦截 */}
      <section className="rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            模拟建仓与红线检验表
          </h3>
          <span className="text-[11px] text-slate-500">YTM &gt; 10% 单户 ≤ 500 张</span>
        </div>

        {rows.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            暂未添加建仓标的，请从上方下拉框选择或在「选债雷达」中点击转债加入。
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {rows.map(
              ({
                item,
                bond,
                ev,
                marketValueWan,
                lotsPerAccount,
                violatesEntertainmentCap,
                violatesFundamentalRule,
                weightPct,
              }) => (
                <div key={bond.id} className="p-4 space-y-3 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <button
                          type="button"
                          onClick={() => onSelectBond(bond)}
                          className="text-sm font-semibold text-slate-900 dark:text-white hover:text-[#0F4C81] dark:hover:text-sky-400"
                        >
                          {bond.name}
                        </button>
                        <span className="text-xs font-mono tabular-nums text-slate-400">
                          {bond.code}
                        </span>
                        <span className="text-xs font-mono tabular-nums text-slate-500">
                          {bond.price.toFixed(2)}元 · YTM {bond.ytm.toFixed(2)}%
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {ev.tierLabel} · 市值{' '}
                        <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {marketValueWan.toFixed(2)}万
                        </strong>{' '}
                        ({weightPct.toFixed(1)}%)
                      </div>
                    </div>

                    {/* 张数与账户数调节器（移动端紧凑网格绝不溢出） */}
                    <div className="flex items-center gap-2 shrink-0">
                      <label className="flex items-center gap-1 text-xs text-slate-500">
                        <span className="shrink-0">张数</span>
                        <input
                          type="number"
                          min="10"
                          step="100"
                          value={item.lots}
                          onChange={(e) =>
                            onUpdatePosition(bond.id, Number(e.target.value) || 0, item.accounts)
                          }
                          className="w-20 min-h-[38px] px-2 py-1 text-xs font-mono font-semibold tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white text-right"
                        />
                      </label>

                      <label className="flex items-center gap-1 text-xs text-slate-500">
                        <span className="shrink-0">户数</span>
                        <input
                          type="number"
                          min="1"
                          max="10"
                          value={item.accounts}
                          onChange={(e) =>
                            onUpdatePosition(bond.id, item.lots, Number(e.target.value) || 1)
                          }
                          className="w-14 min-h-[38px] px-2 py-1 text-xs font-mono font-semibold tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white text-right"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => onUpdatePosition(bond.id, 0, 1)}
                        aria-label={`移除${bond.name}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {violatesEntertainmentCap ? (
                    <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="flex items-start gap-2 text-rose-800 dark:text-rose-300">
                        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          <strong>触发规则③红线：</strong>YTM {bond.ytm.toFixed(2)}% &gt; 10%，单户{' '}
                          <strong className="font-mono tabular-nums">
                            {Math.round(lotsPerAccount)} 张
                          </strong>{' '}
                          已超过 500 张娱乐上限！
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePosition(
                            bond.id,
                            ENTERTAINMENT_MAX_LOTS_PER_ACCOUNT * item.accounts,
                            item.accounts
                          )
                        }
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-rose-700 text-white font-medium whitespace-nowrap shrink-0"
                      >
                        压降至 {ENTERTAINMENT_MAX_LOTS_PER_ACCOUNT * item.accounts} 张
                      </button>
                    </div>
                  ) : violatesFundamentalRule ? (
                    <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-800 dark:text-rose-300">
                      <span className="flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        触发规则⑤排雷红线，建议清仓移除。
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdatePosition(bond.id, 0, 1)}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-rose-700 text-white font-medium"
                      >
                        移除标的
                      </button>
                    </div>
                  ) : bond.ytm > 10 ? (
                    <div className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>已合规控制为娱乐仓：单户 {Math.round(lotsPerAccount)} 张（≤ 500 张）</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        合规 · 单户 {Math.round(lotsPerAccount)} 张 · 剩余{' '}
                        {bond.remainingYears.toFixed(2)} 年
                      </span>
                    </div>
                  )}
                </div>
              )
            )}
          </div>
        )}
      </section>
    </div>
  );
};
