import React, { useCallback, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Filter,
  Moon,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Sun,
} from 'lucide-react';
import { AddBondModal } from './components/AddBondModal';
import { BondDetailSheet } from './components/BondDetailSheet';
import { BondScreener } from './components/BondScreener';
import { ImportAndBuildView } from './components/ImportAndBuildView';
import { MarketOverview } from './components/MarketOverview';
import { PositionGuardrail } from './components/PositionGuardrail';
import {
  ConvertibleBond,
  ENTERTAINMENT_MAX_LOTS_PER_ACCOUNT,
  evaluateBondStrategy,
  ScreenerFilters,
} from './engine/strategyEngine';
import { useAndroidBack } from './hooks/useAndroidBack';
import { useBondStore } from './hooks/useBondStore';

type AppTab = 'overview' | 'screener' | 'guardrail' | 'deploy';

const NAV_ITEMS: {
  id: AppTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: '市场水位与策略', shortLabel: '水位策略', icon: Compass },
  { id: 'screener', label: '选债套利雷达', shortLabel: '选债雷达', icon: Filter },
  { id: 'guardrail', label: '排雷与仓位红线', shortLabel: '仓位风控', icon: ShieldAlert },
  { id: 'deploy', label: '数据源 / APK', shortLabel: '数据/APK', icon: Smartphone },
];

export default function App() {
  const {
    bonds,
    market,
    setMarket,
    positions,
    totalCapitalWan,
    setTotalCapitalWan,
    taxConfig,
    setTaxConfig,
    darkMode,
    setDarkMode,
    syncMeta,
    isSyncing,
    syncError,
    refreshLiveMarket,
    upsertBond,
    importBonds,
    deleteBond,
    resetToLiveMarket,
    updatePosition,
  } = useBondStore();

  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [tabHistory, setTabHistory] = useState<AppTab[]>([]);
  const [screenerPreset, setScreenerPreset] =
    useState<ScreenerFilters['presetMode']>('rule4_strict');
  const [screenerKey, setScreenerKey] = useState(0);
  const [selectedBondId, setSelectedBondId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [exitToastVisible, setExitToastVisible] = useState(false);

  const selectedBond = useMemo(
    () => bonds.find((b) => b.id === selectedBondId) ?? null,
    [bonds, selectedBondId]
  );

  const violationCount = useMemo(() => {
    const map = new Map(bonds.map((b) => [b.id, b]));
    return positions.filter((p) => {
      const b = map.get(p.bondId);
      if (!b) return false;
      const ev = evaluateBondStrategy(b, taxConfig);
      const isHighRisk =
        ev.tier === 'entertainment_cap' ||
        ev.taxMetrics.afterTaxYtm > 10 ||
        ev.taxMetrics.preTaxYtm > 12;
      return (
        ev.tier === 'fundamental_exclude' ||
        (isHighRisk && p.lots / Math.max(1, p.accounts) > ENTERTAINMENT_MAX_LOTS_PER_ACCOUNT)
      );
    }).length;
  }, [bonds, positions, taxConfig]);

  const handleNavigateTab = useCallback(
    (tab: AppTab, preset?: ScreenerFilters['presetMode']) => {
      if (tab === 'screener' && preset) {
        setScreenerPreset(preset);
        setScreenerKey((k) => k + 1);
      }
      if (tab !== activeTab) {
        setTabHistory((prev) => [...prev.slice(-10), activeTab]);
        setActiveTab(tab);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    },
    [activeTab]
  );

  // 统一的“返回上一级”逻辑（同时供安卓系统返回键/侧滑手势与顶部返回箭头调用）
  const handleStepBack = useCallback((): boolean => {
    if (addModalOpen) {
      setAddModalOpen(false);
      return true;
    }
    if (selectedBondId !== null) {
      setSelectedBondId(null);
      return true;
    }
    if (tabHistory.length > 0) {
      const prevTab = tabHistory[tabHistory.length - 1];
      setTabHistory((prev) => prev.slice(0, -1));
      setActiveTab(prevTab);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return true;
    }
    if (activeTab !== 'overview') {
      setActiveTab('overview');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return true;
    }
    return false;
  }, [addModalOpen, selectedBondId, tabHistory, activeTab]);

  const showExitToast = useCallback(() => {
    setExitToastVisible(true);
    setTimeout(() => setExitToastVisible(false), 2000);
  }, []);

  useAndroidBack({
    onBack: handleStepBack,
    onShowExitToast: showExitToast,
  });

  const handleAddToPortfolio = (bond: ConvertibleBond, suggestedLots: number) => {
    if (suggestedLots <= 0) return;
    const existing = positions.find((p) => p.bondId === bond.id);
    if (!existing) {
      updatePosition(bond.id, suggestedLots, 1);
    }
    handleNavigateTab('guardrail');
  };

  const activeTitle = NAV_ITEMS.find((item) => item.id === activeTab)?.label ?? '债盾 · 转债套利';
  const showMobileBackArrow = activeTab !== 'overview';

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#F6F8FA] dark:bg-[#0B111A] text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* 桌面端固定左侧导航栏 */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-[#101722] border-r border-slate-200/80 dark:border-slate-800 z-30">
        <div className="h-16 px-6 flex items-center border-b border-slate-100 dark:border-slate-800/80">
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            债盾 · 转债套利
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigateTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0F4C81]/10 dark:bg-sky-500/15 text-[#0F4C81] dark:text-sky-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'guardrail' && violationCount > 0 && (
                  <span className="text-xs font-mono font-bold tabular-nums text-rose-600 dark:text-rose-400">
                    {violationCount}超限
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
          <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <div className="flex items-center justify-between">
              <span>全市场中位数</span>
              <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                {market.currentMedianPrice.toFixed(3)}元
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>实时在市标的</span>
              <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                {bonds.length} 只
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="w-full min-h-[40px] flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {darkMode ? '切换浅色模式' : '切换夜间模式'}
          </button>
        </div>
      </aside>

      {/* 主体内容区域 */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen min-w-0">
        {/* 顶部栏（严格防溢出，子页面左上角提供原生返回上一级箭头） */}
        <header className="sticky top-0 z-30 h-[52px] lg:h-16 bg-white/95 dark:bg-[#101722]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {showMobileBackArrow && (
              <button
                type="button"
                onClick={handleStepBack}
                aria-label="返回上一级"
                className="lg:hidden min-h-[42px] min-w-[42px] -ml-1.5 flex items-center justify-center rounded-xl text-slate-700 dark:text-slate-200 active:bg-slate-100 dark:active:bg-slate-800 shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <span className="lg:hidden text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
              {showMobileBackArrow ? activeTitle : '债盾 · 转债套利'}
            </span>
            <h2 className="hidden lg:block text-base font-semibold text-slate-900 dark:text-white truncate">
              {activeTitle}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? '切换浅色模式' : '切换夜间模式'}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => refreshLiveMarket(true)}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-xl bg-[#0F4C81] text-white hover:bg-[#0c3d68] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? '同步中' : '刷新行情'}
            </button>
          </div>
        </header>

        {/* 主内容视口 */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 lg:pb-10 min-w-0">
          {activeTab === 'overview' && (
            <MarketOverview
              market={market}
              onUpdateMarket={setMarket}
              bonds={bonds}
              taxConfig={taxConfig}
              syncMeta={syncMeta}
              isSyncing={isSyncing}
              syncError={syncError}
              onRefreshLive={() => refreshLiveMarket(true)}
              onNavigateTab={handleNavigateTab}
              onSelectBond={(bond) => setSelectedBondId(bond.id)}
            />
          )}

          {activeTab === 'screener' && (
            <BondScreener
              key={screenerKey}
              bonds={bonds}
              taxConfig={taxConfig}
              onUpdateTaxConfig={setTaxConfig}
              initialPreset={screenerPreset}
              selectedBondId={selectedBondId ?? undefined}
              onSelectBond={(bond) => setSelectedBondId(bond.id)}
              onOpenAddModal={() => setAddModalOpen(true)}
            />
          )}

          {activeTab === 'guardrail' && (
            <PositionGuardrail
              bonds={bonds}
              positions={positions}
              totalCapitalWan={totalCapitalWan}
              taxConfig={taxConfig}
              onChangeTotalCapitalWan={setTotalCapitalWan}
              onUpdatePosition={updatePosition}
              onSelectBond={(bond) => setSelectedBondId(bond.id)}
            />
          )}

          {activeTab === 'deploy' && (
            <ImportAndBuildView
              bonds={bonds}
              syncMeta={syncMeta}
              isSyncing={isSyncing}
              onImportBonds={importBonds}
              onForceRefreshLive={resetToLiveMarket}
              onGoToScreener={() => handleNavigateTab('screener', 'all')}
            />
          )}
        </main>
      </div>

      {/* 移动端底部原生 4-Tab 导航栏 */}
      <nav
        aria-label="主导航"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#101722]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-4 h-[58px]">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigateTab(item.id)}
                className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                  isActive
                    ? 'text-[#0F4C81] dark:text-sky-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="mt-1 text-[10px] font-medium tracking-tight whitespace-nowrap">
                  {item.shortLabel}
                </span>
                {item.id === 'guardrail' && violationCount > 0 && (
                  <span className="absolute top-1 right-3 text-[10px] font-mono font-bold text-rose-600 dark:text-rose-400">
                    {violationCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* 安卓首页双击返回退出 Toast 提示 */}
      {exitToastVisible && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-slate-900/90 text-white text-xs font-medium shadow-lg whitespace-nowrap pointer-events-none">
          再按一次返回键退出应用
        </div>
      )}

      {/* 转债深度拆解抽屉 */}
      <BondDetailSheet
        bond={selectedBond}
        taxConfig={taxConfig}
        onUpdateTaxConfig={setTaxConfig}
        onClose={() => setSelectedBondId(null)}
        onUpdateBond={(updated) => upsertBond(updated)}
        onDeleteBond={(id) => deleteBond(id)}
        onAddToPortfolio={handleAddToPortfolio}
      />

      {/* 手动新增转债弹窗 */}
      <AddBondModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSave={(bond) => {
          upsertBond(bond);
          setSelectedBondId(bond.id);
        }}
      />
    </div>
  );
}
