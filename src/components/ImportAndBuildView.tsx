import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  GitBranch,
  RotateCcw,
  Smartphone,
  Upload,
} from 'lucide-react';
import { ConvertibleBond, parseJisiluText } from '../engine/strategyEngine';

interface ImportAndBuildViewProps {
  bonds: ConvertibleBond[];
  onImportBonds: (incoming: ConvertibleBond[], mode: 'merge' | 'replace') => void;
  onResetSamples: () => void;
  onGoToScreener: () => void;
}

const SAMPLE_PASTE_TEMPLATE = `代码,名称,现价,到期收益率,剩余年限,溢价率,转股价,每股净资产,行业,到期赎回价
110085,通22转债,104.85,3.92%,0.92,46.8%,34.28,11.42,光伏多晶硅,108.5
113625,江山转债,103.60,4.86%,0.78,58.2%,41.50,9.85,家居建材,110.0
110081,闻泰转债,96.40,12.65%,0.89,64.0%,52.30,28.40,半导体ODM,108.0`;

const GIT_COMMANDS = `git init
git add .
git commit -m "feat: 可转债套利建议 Android App"
git branch -M main
git remote add origin https://github.com/你的用户名/cbond-arbitrage-android.git
git push -u origin main`;

export const ImportAndBuildView: React.FC<ImportAndBuildViewProps> = ({
  bonds,
  onImportBonds,
  onResetSamples,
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
      }，并已完成五维策略评分。`,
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
      '代码,名称,现价,到期收益率(%),剩余年限,溢价率(%),转股价,每股净资产,行业,到期赎回价';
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
        b.industry,
        b.redemptionPrice,
      ].join(',')
    );
    const csv = '\uFEFF' + [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cbond-arbitrage-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyGit = async () => {
    try {
      await navigator.clipboard.writeText(GIT_COMMANDS);
      setCopiedGit(true);
      setTimeout(() => setCopiedGit(false), 2000);
    } catch {
      // ignore clipboard error in restricted webview
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* 左侧：集思录实操工作流与数据一键导入 */}
      <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>规则④实操接口</span>
            <span aria-hidden="true">·</span>
            <span>离线本地存储</span>
          </div>
          <h2 className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
            集思录转债数据导入器
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            按规则④操作：注册集思录并开通 8 元/周会员 → 进入“转债数据”按到期收益率排序 → 复制或导出 CSV 粘贴至下方，应用自动计算负时间价值期权路径与 500 张娱乐仓红线。
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#0D141F] border border-slate-200/70 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-300 space-y-1">
          <div className="font-semibold text-slate-800 dark:text-slate-200">
            标准列顺序（支持逗号 CSV 或 Excel/集思录 Tab 直接粘贴）：
          </div>
          <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
            代码, 名称, 现价, 到期收益率, 剩余年限, 溢价率, 转股价, 每股净资产, 行业, 到期赎回价
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg">
              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  importMode === 'merge'
                    ? 'bg-white dark:bg-[#1B2636] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                按代码合并更新
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  importMode === 'replace'
                    ? 'bg-white dark:bg-[#1B2636] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                清空并覆盖
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRawText(SAMPLE_PASTE_TEMPLATE)}
                className="min-h-[36px] px-2.5 py-1 text-xs font-medium text-[#0F4C81] dark:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                填入示例格式
              </button>
              <label className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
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
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="在此粘贴从集思录复制的转债行情数据..."
            className="w-full p-3.5 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D141F] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C81]"
          />

          {feedback && (
            <div
              className={`rounded-xl p-3 text-xs flex items-center justify-between gap-2 ${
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

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <FileSpreadsheet className="w-4 h-4" />
                导出当前库 CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetSamples();
                  setFeedback({ type: 'success', message: '已恢复内置示例样本库与默认水位参数。' });
                }}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 text-xs font-medium rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                恢复内置样本
              </button>
            </div>

            <button
              type="button"
              onClick={handleParseAndImport}
              disabled={!rawText.trim()}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-5 py-2 text-sm font-medium rounded-xl bg-[#0F4C81] text-white hover:bg-[#0c3d68] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              解析并运行策略评估
            </button>
          </div>
        </div>
      </section>

      {/* 右侧：GitHub 推送自动构建 Android APK 流水线 */}
      <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#121A26] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Smartphone className="w-3.5 h-3.5 text-[#0F4C81] dark:text-sky-400" />
            <span>Android APK 云端构建就绪</span>
          </div>
          <h2 className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
            推送 GitHub 自动打包 APK
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            工程已预置 Capacitor 封装配置与 GitHub Actions 构建流水线，推送到 GitHub 后自动产出可直接安装的安卓安装包，纯本地离线运行，零外部密钥依赖。
          </p>
        </div>

        {/* 预置构建配置文件清单 */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D141F] text-xs">
          <div className="p-3 flex items-center justify-between gap-2">
            <div>
              <div className="font-mono font-medium text-slate-800 dark:text-slate-200">
                capacitor.config.json
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                包名 com.cbond.arbitrage · 应用名 债盾转债套利
              </div>
            </div>
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
              已就绪
            </span>
          </div>
          <div className="p-3 flex items-center justify-between gap-2">
            <div>
              <div className="font-mono font-medium text-slate-800 dark:text-slate-200">
                .github/workflows/build-apk.yml
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Node 22 + JDK 21 + Android SDK → Gradle assembleDebug
              </div>
            </div>
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
              已就绪
            </span>
          </div>
          <div className="p-3 flex items-center justify-between gap-2">
            <div>
              <div className="font-mono font-medium text-slate-800 dark:text-slate-200">
                BUILD_APK.md
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                包含推送、Actions 下载与 Tag 自动发版说明
              </div>
            </div>
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
              已就绪
            </span>
          </div>
        </div>

        {/* 三步构建流程 */}
        <ol className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
          <li className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
              1
            </span>
            <span>导出项目代码并在本地目录执行下方 Git 命令推送至你的 GitHub 仓库。</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
              2
            </span>
            <span>进入 GitHub 仓库的 <strong>Actions</strong> 标签页，等待 <strong>Build Android APK</strong> 自动编译完成（约 3~5 分钟）。</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
              3
            </span>
            <span>在 Artifacts 下载 <strong>cbond-arbitrage-android-apk</strong>，解压得到 <code className="font-mono text-slate-800 dark:text-slate-200">cbond-arbitrage-debug.apk</code> 安装到安卓手机。</span>
          </li>
        </ol>

        {/* 一键复制 Git 推送命令 */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
              <GitBranch className="w-3.5 h-3.5" />
              推送至 GitHub 命令
            </span>
            <button
              type="button"
              onClick={handleCopyGit}
              className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 text-xs font-medium text-[#0F4C81] dark:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              {copiedGit ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedGit ? '已复制' : '复制命令'}
            </button>
          </div>
          <pre className="p-3.5 rounded-xl bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto leading-relaxed">
            {GIT_COMMANDS}
          </pre>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>支持推送 v1.0.0 等版本标签，GitHub Actions 将自动在 Releases 页面附带 APK 直接下载链接。</span>
        </div>
      </section>
    </div>
  );
};
