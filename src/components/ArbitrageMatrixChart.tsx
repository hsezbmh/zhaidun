import React from 'react';
import { ConvertibleBond, evaluateBondStrategy } from '../engine/strategyEngine';

interface ArbitrageMatrixChartProps {
  bonds: ConvertibleBond[];
  selectedBondId?: string;
  onSelectBond: (bond: ConvertibleBond) => void;
}

/**
 * 策略四象限与信用红线散点矩阵（SVG 自绘，零外部图表依赖，适配移动端与桌面端）
 * 横轴：到期税前年化收益率 YTM (%)，覆盖 -3% ~ 18%
 * 纵轴：转债现价 (元)，覆盖 85 ~ 125 元
 * 高亮区：
 *   - 黄金套利区（规则④）：YTM 0~5%, 现价 100~110元
 *   - 性价比博弈带（规则③）：YTM 5~10%, 现价 95~112元
 *   - 违约警戒区（规则③红线）：YTM > 10%（单户限500张）
 */
export const ArbitrageMatrixChart: React.FC<ArbitrageMatrixChartProps> = ({
  bonds,
  selectedBondId,
  onSelectBond,
}) => {
  const width = 640;
  const height = 270;
  const pad = { top: 20, right: 20, bottom: 38, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const minYtm = -3;
  const maxYtm = 18;
  const minPrice = 84;
  const maxPrice = 124;

  const xScale = (ytm: number) => {
    const clamped = Math.min(maxYtm, Math.max(minYtm, ytm));
    return pad.left + ((clamped - minYtm) / (maxYtm - minYtm)) * plotW;
  };

  const yScale = (price: number) => {
    const clamped = Math.min(maxPrice, Math.max(minPrice, price));
    return pad.top + ((maxPrice - clamped) / (maxPrice - minPrice)) * plotH;
  };

  const ytmTicks = [-2, 0, 5, 10, 15];
  const priceTicks = [90, 100, 110, 120];

  return (
    <div className="rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            现价 × 到期收益率（YTM）套利坐标矩阵
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            点击任意转债点位即可展开规则④期权路径与规则⑤排雷详情
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/30 border border-emerald-600/60" />
            规则④黄金带 (0~5% / 100~110元)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/20 border border-amber-600/50" />
            性价比带 (5~10%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500/20 border border-rose-600/50" />
            娱乐红线 (&gt;10% 限500张)
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[340px]"
          role="img"
          aria-label="可转债现价与到期收益率套利坐标图"
        >
          {/* 1. 规则④黄金套利框：0~5% YTM, 100~110元 */}
          <rect
            x={xScale(0)}
            y={yScale(110)}
            width={xScale(5) - xScale(0)}
            height={yScale(100) - yScale(110)}
            className="fill-emerald-500/12 dark:fill-emerald-400/15 stroke-emerald-600/50 dark:stroke-emerald-400/50"
            strokeDasharray="4 3"
            strokeWidth="1"
          />
          <text
            x={xScale(2.5)}
            y={yScale(110) - 5}
            textAnchor="middle"
            className="fill-emerald-700 dark:fill-emerald-400 text-[10px] font-medium"
          >
            规则④核心带
          </text>

          {/* 2. 规则③性价比带：5~10% YTM, 95~112元 */}
          <rect
            x={xScale(5)}
            y={yScale(112)}
            width={xScale(10) - xScale(5)}
            height={yScale(95) - yScale(112)}
            className="fill-amber-500/10 dark:fill-amber-400/10 stroke-amber-600/40 dark:stroke-amber-400/40"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          {/* 3. YTM > 10% 违约红线区域 */}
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
            x={xScale(14)}
            y={pad.top + 14}
            textAnchor="middle"
            className="fill-rose-700 dark:fill-rose-400 text-[10px] font-semibold"
          >
            YTM&gt;10% 仅限500张娱乐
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
                x={pad.left - 8}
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

          {/* 坐标轴标题 */}
          <text
            x={pad.left + plotW / 2}
            y={height - 2}
            textAnchor="middle"
            className="fill-slate-500 dark:fill-slate-400 text-[10px]"
          >
            到期税前年化收益率 YTM (%)
          </text>
          <text
            x={12}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 12 ${pad.top + plotH / 2})`}
            className="fill-slate-500 dark:fill-slate-400 text-[10px]"
          >
            现价 (元)
          </text>

          {/* 转债散点 */}
          {bonds.map((bond) => {
            const ev = evaluateBondStrategy(bond);
            const cx = xScale(bond.ytm);
            const cy = yScale(bond.price);
            const isSelected = bond.id === selectedBondId;

            let fillClass = 'fill-slate-400 dark:fill-slate-500';
            if (ev.tier === 'core_arbitrage') fillClass = 'fill-emerald-600 dark:fill-emerald-400';
            else if (ev.tier === 'credit_sweet_spot') fillClass = 'fill-amber-600 dark:fill-amber-400';
            else if (ev.tier === 'entertainment_cap') fillClass = 'fill-rose-600 dark:fill-rose-400';
            else if (ev.tier === 'fundamental_exclude') fillClass = 'fill-slate-500 dark:fill-slate-600';

            const radius = bond.remainingYears <= 1.0 ? 6 : 4.5;

            return (
              <g
                key={bond.id}
                onClick={() => onSelectBond(bond)}
                className="cursor-pointer group"
              >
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
                  className={`${fillClass} stroke-white dark:stroke-[#121A26] transition-transform`}
                  strokeWidth="1.5"
                />
                <text
                  x={cx}
                  y={cy - radius - 4}
                  textAnchor="middle"
                  className="fill-slate-700 dark:fill-slate-200 text-[10px] font-medium pointer-events-none"
                >
                  {bond.name.replace('转债', '')}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
