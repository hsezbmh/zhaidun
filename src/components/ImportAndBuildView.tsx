import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  GitBranch,
  RefreshCw,
  Smartphone,
  Upload,
} from 'lucide-react';
import { ConvertibleBond, parseJisiluText } from '../engine/strategyEngine';
import { SyncMeta } from '../hooks/useBondStore';

interface ImportAndBuildViewProps {
  bonds: ConvertibleBond[];
  syncMeta: SyncMeta | null;
  isSyncing: boolean;
  onImportBonds: (incoming: ConvertibleBond[], mode: 'merge' | 'replace') => void;
  onForceRefreshLive: () => void;
  onGoToScreener: () => void;
}

const SAMPLE_PASTE_TEMPLATE = `代码,名称,现价,到期收益率,剩余年限,溢价率,转股价,每股净资产,行业,到期赎回价
127049,希望转2,102.88,4.51%,0.89,51.5%,10.60,5.20,农牧周期,108.0
113627,太平转债,108.46,2.41%,0.59,103.0%,48.20,10.50,消费制造,110.0`;

const GIT_COMMANDS = `git add .
git commit -m "fix: 实时数据源与安卓布局/返回键修复"
git push`;

export const ImportAndBuildView: React.FC<ImportAndBuildViewProps> = ({
  bonds,
  syncMeta,
  isSyncing,
  onImportBonds,
  onForceRefreshLive,
  onGoToScreener,
}) => {
  const [rawText, setRawText] = useState('');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [copiedGit, setCopiedGit] = useState(false);

  const handleParseAndImport = () => {
    const { bonds: parsed, errors } = parseJisiluText(rawText);
    if (parsed.length === 0) {
      setFeedback({
        type: 'error',
        message: errors[0] || '未解析到有效转债行，请检查列顺序。',
      });
      return;
    }
    onImportBonds(parsed, importMode);
    setFeedback({
      type: 'success',
      message: `已成功${importMode === 'replace' ? '覆盖导入' : '合并导入'} ${parsed.length} 只转债${
        errors.length > 0 ? `（跳过 ${errors.length} 行格式异常）` : ''
      }。`,
    });
    setRawText('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setRawText(content);
      setFeedback(null);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleExportCsv = () => {
    const header =
      '代码,名称,现价,到期收益率(%),剩余年限,溢价率(%),转股价,每股净资产,正股,到期赎回价';
    const lines = bonds.map((b) =>
      [
        b.code,
        b.name,
        b.price,
        b.ytm,
        b.remainingYears,
        b.premiumRate,
        b.convertPrice,
        b.bvps,
        b.stockName,
        b.redemptionPrice,
      ].join(',')
    );
    const csv = '\uFEFF' + [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cbond-live-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyGit = async () => {
    try {
      await navigator.clipboard.writeText(GIT_COMMANDS);
      setCopiedGit(true);
      setTimeout(() => setCopiedGit(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-w-0">
      {/* 左侧：实时行情源状态 + 集思录会员 CSV 补充导入 */}
      <section className="lg:col-span-7 min-w-0 rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-5 overflow-hidden">
        <div className="space-y-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            实时行情数据源与集思录导入
          </h2>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            应用默认直连「东方财富在市转债档案 + 同花顺最新转股价 + 腾讯实时行情 + 集思录全市场中位数」，自动剔除已退市或未上市标的。您也可随时粘贴集思录 8 元周卡导出的 CSV 进一步补充字段。
          </p>
          {syncMeta && (
            <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <div>
                当前在市标的：<strong className="font-mono tabular-nums">{syncMeta.activeCount}</strong> 只
              </div>
              <div className="break-words">数据来源：{syncMeta.sourceLabel}</div>
              <div>最近更新：<span className="font-mono tabular-nums">{syncMeta.fetchedAt}</span></div>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg">
              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  importMode === 'merge'
                    ? 'bg-white dark:bg-[#1B2636] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                合并更新
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  importMode === 'replace'
                    ? 'bg-white dark:bg-[#1B2636] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                清空覆盖
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRawText(SAMPLE_PASTE_TEMPLATE)}
                className="min-h-[36px] px-2.5 py-1 text-xs font-medium text-[#0F4C81] dark:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                示例格式
              </button>
              <label className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                上传 CSV
                <input
                  type="file"
                  accept=".csv,.txt,.tsv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="可选：在此粘贴集思录复制的转债行情（代码,名称,现价,到期收益率,剩余年限...）"
            className="w-full p-3 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D141F] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C81]"
          />

          {feedback && (
            <div
              className={`rounded-xl p-3 text-xs flex flex-wrap items-center justify-between gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                  : 'bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
              }`}
            >
              <span>{feedback.message}</span>
              {feedback.type === 'success' && (
                <button
                  type="button"
                  onClick={onGoToScreener}
                  className="font-semibold underline whitespace-nowrap"
                >
                  前往选债雷达
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onForceRefreshLive}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              拉取最新实盘行情
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="w-4 h-4" />
              导出 CSV
            </button>

            <button
              type="button"
              onClick={handleParseAndImport}
              disabled={!rawText.trim()}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 text-xs font-medium rounded-xl bg-[#0F4C81] text-white hover:bg-[#0c3d68] disabled:opacity-40"
            >
              解析导入
            </button>
          </div>
        </div>
      </section>

      {/* 右侧：GitHub 推送自动打包 APK */}
      <section className="lg:col-span-5 min-w-0 rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4 overflow-hidden">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Smartphone className="w-3.5 h-3.5 text-[#0F4C81] dark:text-sky-400 shrink-0" />
            <span>Android APK 云端构建就绪</span>
          </div>
          <h2 className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
            推送 GitHub 自动打包 APK
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            已开启原生 CapacitorHttp 直连行情与 Android 15 安全区边距，并接入原生返回键栈管理，推送到 GitHub 自动产出最新 APK。
          </p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D141F] text-xs">
          <div className="p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-mono font-medium text-slate-800 dark:text-slate-200 truncate">
                capacitor.config.json
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                CapacitorHttp + Edge-to-Edge 安全边距
              </div>
            </div>
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
              已启用
            </span>
          </div>
          <div className="p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-mono font-medium text-slate-800 dark:text-slate-200 truncate">
                .github/workflows/build-apk.yml
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                Capacitor 7 + @capacitor/app + Gradle
              </div>
            </div>
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
              已就绪
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
              <GitBranch className="w-3.5 h-3.5" />
              推送命令
            </span>
            <button
              type="button"
              onClick={handleCopyGit}
              className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 text-xs font-medium text-[#0F4C81] dark:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              {copiedGit ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedGit ? '已复制' : '复制'}
            </button>
          </div>
          <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 text-[11px] font-mono whitespace-pre-wrap break-all leading-relaxed">
            {GIT_COMMANDS}
          </pre>
        </div>

        <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <Download className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>在 GitHub 仓库 Actions → Build Android APK → Artifacts 中下载 cbond-arbitrage-android-apk 解压安装。</span>
        </div>
      </section>
    </div>
  );
};
