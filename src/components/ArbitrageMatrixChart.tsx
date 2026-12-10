import React, { useMemo } from 'react';
import { ConvertibleBond, evaluateBondStrategy } from '../engine/strategyEngine';

interface ArbitrageMatrixChartProps {
  bonds: ConvertibleBond[];
  selectedBondId?: string;
  onSelectBond: (bond: ConvertibleBond) => void;
}

/**
 * 策略四象限与信用红线散点矩阵（自适应 320px~1440px 屏幕，零水平溢出）
 * 自动聚焦重点观察带（现价 65~130 元，YTM -5%~25%），仅标注核心套利与警戒红线代表标的避免 300+ 点位文字重叠
 */
export const ArbitrageMatrixChart: React.FC<ArbitrageMatrixChartProps> = ({
  bonds,
  selectedBondId,
  onSelectBond,
}) => {
  const width = 600;
  const height = 270;
  const pad = { top: 22, right: 16, bottom: 38, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const minYtm = -5;
  const maxYtm = 22;
  const minPrice = 68;
  const maxPrice = 132;

  const xScale = (ytm: number) => {
    const clamped = Math.min(maxYtm, Math.max(minYtm, ytm));
    return pad.left + ((clamped - minYtm) / (maxYtm - minYtm)) * plotW;
  };

  const yScale = (price: number) => {
    const clamped = Math.min(maxPrice, Math.max(minPrice, price));
    return pad.top + ((maxPrice - clamped) / (maxPrice - minPrice)) * plotH;
  };

  const { plotted, labeledIds } = useMemo(() => {
    const candidates = bonds
      .filter((b) => b.price >= 60 && b.price <= 132 && b.ytm >= -6)
      .map((bond) => ({ bond, ev: evaluateBondStrategy(bond) }));

    // 优先为选中标的、核心套利标的、高危警戒标的显示文字标签（最多 8 个避免拥挤）
    const ids = new Set<string>();
    if (selectedBondId) ids.add(selectedBondId);

    const priority = candidates
      .filter((x) => x.ev.tier === 'core_arbitrage' || x.ev.tier === 'entertainment_cap')
      .sort((a, b) => Math.abs(b.bond.ytm) - Math.abs(a.bond.ytm));

    for (const item of priority) {
      if (ids.size >= 8) break;
      ids.add(item.bond.id);
    }

    return { plotted: candidates, labeledIds: ids };
  }, [bonds, selectedBondId]);

  const ytmTicks = [-5, 0, 5, 10, 15, 20];
  const priceTicks = [75, 90, 100, 110, 125];

  return (
    <div className="rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            现价 × 到期收益率（YTM）套利坐标图
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            展示现价 ≤ 132 元的重点带（{plotted.length} 只在市标的），点击点位查看详情
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/30 border border-emerald-600/60 shrink-0" />
            规则④核心(0~5%)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/20 border border-amber-600/50 shrink-0" />
            性价比(5~10%)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500/20 border border-rose-600/50 shrink-0" />
            红线(&gt;10%限500张)
          </span>
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block"
          role="img"
          aria-label="可转债现价与到期收益率套利坐标图"
        >
          {/* 规则④黄金套利带：0~5% YTM, 100~110元 */}
          <rect
            x={xScale(0)}
            y={yScale(110)}
            width={xScale(5) - xScale(0)}
            height={yScale(100) - yScale(110)}
            className="fill-emerald-500/15 dark:fill-emerald-400/15 stroke-emerald-600/60 dark:stroke-emerald-400/60"
            strokeDasharray="4 3"
            strokeWidth="1"
          />

          {/* 规则③性价比带：5~10% YTM, 90~115元 */}
          <rect
            x={xScale(5)}
            y={yScale(115)}
            width={xScale(10) - xScale(5)}
            height={yScale(90) - yScale(115)}
            className="fill-amber-500/10 dark:fill-amber-400/10 stroke-amber-600/40 dark:stroke-amber-400/40"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          {/* YTM > 10% 违约警戒红线区 */}
          <rect
            x={xScale(10)}
            y={pad.top}
            width={xScale(maxYtm) - xScale(10)}
            height={plotH}
            className="fill-rose-500/8 dark:fill-rose-500/12"
          />
          <line
            x1={xScale(10)}
            x2={xScale(10)}
            y1={pad.top}
            y2={pad.top + plotH}
            className="stroke-rose-600/70 dark:stroke-rose-400/70"
            strokeDasharray="4 3"
            strokeWidth="1.2"
          />
          <text
            x={xScale(16)}
            y={pad.top + 14}
            textAnchor="middle"
            className="fill-rose-700 dark:fill-rose-400 text-[10px] font-semibold"
          >
            YTM&gt;10% 限500张娱乐
          </text>

          {/* 网格线与刻度 */}
          {priceTicks.map((p) => (
            <g key={p}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={yScale(p)}
                y2={yScale(p)}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth="1"
              />
              <text
                x={pad.left - 6}
                y={yScale(p) + 3.5}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
              >
                {p}
              </text>
            </g>
          ))}

          {ytmTicks.map((t) => (
            <g key={t}>
              <line
                x1={xScale(t)}
                x2={xScale(t)}
                y1={pad.top}
                y2={pad.top + plotH}
                className="stroke-slate-200/70 dark:stroke-slate-800/80"
                strokeWidth="1"
              />
              <text
                x={xScale(t)}
                y={height - 16}
                textAnchor="middle"
                className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
              >
                {t}%
              </text>
            </g>
          ))}

          <text
            x={pad.left + plotW / 2}
            y={height - 2}
            textAnchor="middle"
            className="fill-slate-500 dark:fill-slate-400 text-[10px]"
          >
            到期税前收益率 YTM (%)
          </text>
          <text
            x={11}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 11 ${pad.top + plotH / 2})`}
            className="fill-slate-500 dark:fill-slate-400 text-[10px]"
          >
            现价(元)
          </text>

          {/* 点位绘制 */}
          {plotted.map(({ bond, ev }) => {
            const cx = xScale(bond.ytm);
            const cy = yScale(bond.price);
            const isSelected = bond.id === selectedBondId;
            const showLabel = labeledIds.has(bond.id);

            let fillClass = 'fill-slate-400/70 dark:fill-slate-500/70';
            if (ev.tier === 'core_arbitrage') fillClass = 'fill-emerald-600 dark:fill-emerald-400';
            else if (ev.tier === 'credit_sweet_spot') fillClass = 'fill-amber-600 dark:fill-amber-400';
            else if (ev.tier === 'entertainment_cap') fillClass = 'fill-rose-600 dark:fill-rose-400';

            const radius = isSelected
              ? 6.5
              : ev.tier === 'core_arbitrage' || ev.tier === 'entertainment_cap'
                ? 5
                : 3.5;

            // 防止右侧点位文字超出 SVG 边界
            const textAnchor = cx > width - 68 ? 'end' : cx < pad.left + 44 ? 'start' : 'middle';

            return (
              <g key={bond.id} onClick={() => onSelectBond(bond)} className="cursor-pointer">
                {isSelected && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={radius + 4}
                    className="fill-none stroke-[#0F4C81] dark:stroke-sky-400"
                    strokeWidth="2"
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius}
                  className={`${fillClass} stroke-white dark:stroke-[#121A26]`}
                  strokeWidth="1.2"
                />
                {showLabel && (
                  <text
                    x={cx}
                    y={cy - radius - 4}
                    textAnchor={textAnchor}
                    className="fill-slate-800 dark:fill-slate-100 text-[10px] font-medium pointer-events-none"
                  >
                    {bond.name.replace('转债', '')}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
