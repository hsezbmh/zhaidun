import React, { useState } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import {
  AssetBacking,
  CashFlowTrend,
  ConvertibleBond,
  IndustryVolatility,
  RevenueScale,
} from '../engine/strategyEngine';

interface AddBondModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (bond: ConvertibleBond) => void;
}

export const AddBondModal: React.FC<AddBondModalProps> = ({ open, onClose, onSave }) => {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [stockName, setStockName] = useState('');
  const [industry, setIndustry] = useState('周期制造');
  const [price, setPrice] = useState('105.50');
  const [ytm, setYtm] = useState('3.20');
  const [remainingYears, setRemainingYears] = useState('0.85');
  const [redemptionPrice, setRedemptionPrice] = useState('110.0');
  const [premiumRate, setPremiumRate] = useState('38.0');
  const [convertPrice, setConvertPrice] = useState('12.50');
  const [bvps, setBvps] = useState('6.80');
  const [remainingSizeYi, setRemainingSizeYi] = useState('8.5');
  const [rating, setRating] = useState('AA');
  const [balanceSheetRepayable, setBalanceSheetRepayable] =
    useState<ConvertibleBond['balanceSheetRepayable']>('manageable');
  const [cashFlowTrend, setCashFlowTrend] = useState<CashFlowTrend>('positive_stable');
  const [revenueScale, setRevenueScale] = useState<RevenueScale>('large_stable');
  const [assetBacking, setAssetBacking] = useState<AssetBacking>('heavy_valuable');
  const [industryVolatility, setIndustryVolatility] = useState<IndustryVolatility>('high_cyclical');
  const [note, setNote] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    const p = Number.parseFloat(price) || 105;
    const cp = Number.parseFloat(convertPrice) || 10;
    const prem = Number.parseFloat(premiumRate) || 30;
    const newBond: ConvertibleBond = {
      id: `manual-${code.trim()}-${Date.now()}`,
      code: code.trim(),
      name: name.trim(),
      stockName: stockName.trim() || name.trim().replace(/转债|转\d+/g, ''),
      industry: industry.trim() || '周期制造',
      price: p,
      ytm: Number.parseFloat(ytm) || 0,
      remainingYears: Math.max(0.05, Number.parseFloat(remainingYears) || 0.8),
      redemptionPrice: Number.parseFloat(redemptionPrice) || 110,
      premiumRate: prem,
      convertPrice: cp,
      bvps: Number.parseFloat(bvps) || 5,
      stockPrice: Number(((cp * (p / 100)) / (1 + prem / 100)).toFixed(2)),
      remainingSizeYi: Number.parseFloat(remainingSizeYi) || 10,
      rating: rating.trim() || 'AA',
      balanceSheetRepayable,
      cashFlowTrend,
      revenueScale,
      assetBacking,
      industryVolatility,
      note: note.trim() || undefined,
      source: 'manual',
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSave(newBond);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] bg-white dark:bg-[#121A26] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="返回上一级"
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="flex-1 text-base font-semibold text-slate-900 dark:text-white truncate">
            手动录入可转债
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-slate-500">转债代码 *</span>
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="如 110085"
                className="mt-1 w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">转债名称 *</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="如 通22转债"
                className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">正股名称</span>
              <input
                value={stockName}
                onChange={(e) => setStockName(e.target.value)}
                placeholder="选填"
                className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">所属行业</span>
              <input
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs text-slate-500">现价 (元)</span>
              <input
                type="number"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">到期YTM (%)</span>
              <input
                type="number"
                step="0.01"
                value={ytm}
                onChange={(e) => setYtm(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">剩余年限 (年)</span>
              <input
                type="number"
                step="0.01"
                value={remainingYears}
                onChange={(e) => setRemainingYears(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white"
              />
            </label>

            <label className="block">
              <span className="text-xs text-slate-500">溢价率 (%)</span>
              <input
                type="number"
                step="0.1"
                value={premiumRate}
                onChange={(e) => setPremiumRate(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">转股价 (元)</span>
              <input
                type="number"
                step="0.01"
                value={convertPrice}
                onChange={(e) => setConvertPrice(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">每股净资产</span>
              <input
                type="number"
                step="0.01"
                value={bvps}
                onChange={(e) => setBvps(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs text-slate-500">到期赎回价</span>
              <input
                type="number"
                step="0.1"
                value={redemptionPrice}
                onChange={(e) => setRedemptionPrice(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">剩余规模(亿)</span>
              <input
                type="number"
                step="0.1"
                value={remainingSizeYi}
                onChange={(e) => setRemainingSizeYi(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">信用评级</span>
              <input
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="block">
              <span className="text-xs text-slate-500">资产负债表偿债评估</span>
              <select
                value={balanceSheetRepayable}
                onChange={(e) =>
                  setBalanceSheetRepayable(
                    e.target.value as ConvertibleBond['balanceSheetRepayable']
                  )
                }
                className="mt-1 w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-800 dark:text-slate-100"
              >
                <option value="strong">充裕（轻松还债）</option>
                <option value="manageable">可控（努努力还得起）</option>
                <option value="stretched">紧张（依赖下修/再融资）</option>
                <option value="distressed">困难（违约风险大）</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs text-slate-500">经营性现金流</span>
              <select
                value={cashFlowTrend}
                onChange={(e) => setCashFlowTrend(e.target.value as CashFlowTrend)}
                className="mt-1 w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-800 dark:text-slate-100"
              >
                <option value="positive_growing">为正且改善</option>
                <option value="positive_stable">为正且平稳</option>
                <option value="negative_cyclical">周期低谷暂负</option>
                <option value="negative_shrinking">为负且萎缩（排雷）</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs text-slate-500">营收规模</span>
              <select
                value={revenueScale}
                onChange={(e) => setRevenueScale(e.target.value as RevenueScale)}
                className="mt-1 w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-800 dark:text-slate-100"
              >
                <option value="large_stable">营收大且未萎缩</option>
                <option value="medium_stable">中等体量平稳</option>
                <option value="shrinking">营收萎缩</option>
                <option value="severe_decline">严重萎缩</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs text-slate-500">设备重资产价值</span>
              <select
                value={assetBacking}
                onChange={(e) => setAssetBacking(e.target.value as AssetBacking)}
                className="mt-1 w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-800 dark:text-slate-100"
              >
                <option value="heavy_valuable">设备/产能有底价</option>
                <option value="moderate">一般资产</option>
                <option value="light_or_impaired">轻资产/严重减值</option>
              </select>
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs text-slate-500">行业波动属性</span>
              <select
                value={industryVolatility}
                onChange={(e) => setIndustryVolatility(e.target.value as IndustryVolatility)}
                className="mt-1 w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-800 dark:text-slate-100"
              >
                <option value="high_cyclical">高波动周期行业</option>
                <option value="high_tech">高波动科技成长</option>
                <option value="medium">中等波动</option>
                <option value="low_defensive">低波动防御</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-xs text-slate-500">备注</span>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="记录资产负债表货币资金、下修公告或白衣骑士逻辑..."
              className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D141F] text-slate-900 dark:text-white"
            />
          </label>

          <div className="pt-2 pb-safe flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
            >
              取消
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 text-sm font-medium rounded-xl bg-[#0F4C81] text-white hover:bg-[#0c3d68]"
            >
              保存并评分
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
