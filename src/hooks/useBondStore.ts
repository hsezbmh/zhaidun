import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  ConvertibleBond,
  DEFAULT_MARKET_CONTEXT,
  DEFAULT_TAX_FEE_CONFIG,
  MarketContext,
  PositionPlanItem,
  TaxFeeConfig,
} from '../engine/strategyEngine';
import {
  fetchLiveConvertibleMarket,
  LiveMarketPayload,
} from '../services/liveMarketService';

const STORAGE_KEYS = {
  bonds: 'cbond_shield_live_bonds_v2',
  overrides: 'cbond_shield_user_overrides_v2',
  market: 'cbond_shield_market_v2',
  positions: 'cbond_shield_positions_v2',
  totalCapitalWan: 'cbond_shield_capital_wan_v2',
  taxConfig: 'cbond_shield_tax_config_v1',
  theme: 'cbond_shield_theme_v1',
  syncMeta: 'cbond_shield_sync_meta_v2',
};

type UserFundamentalOverride = Pick<
  ConvertibleBond,
  | 'cashFlowTrend'
  | 'revenueScale'
  | 'assetBacking'
  | 'industryVolatility'
  | 'balanceSheetRepayable'
  | 'note'
>;

export interface SyncMeta {
  fetchedAt: string;
  sourceLabel: string;
  activeCount: number;
}

export function useBondStore() {
  const [bonds, setBonds] = useState<ConvertibleBond[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.bonds);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [overrides, setOverrides] = useState<Record<string, UserFundamentalOverride>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.overrides);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {};
  });

  const [market, setMarket] = useState<MarketContext>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.market);
      if (saved) return { ...DEFAULT_MARKET_CONTEXT, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_MARKET_CONTEXT;
  });

  const [taxConfig, setTaxConfig] = useState<TaxFeeConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.taxConfig);
      if (saved) return { ...DEFAULT_TAX_FEE_CONFIG, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_TAX_FEE_CONFIG;
  });

  const [syncMeta, setSyncMeta] = useState<SyncMeta | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.syncMeta);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return null;
  });

  const [positions, setPositions] = useState<PositionPlanItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.positions);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [totalCapitalWan, setTotalCapitalWan] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.totalCapitalWan);
      if (saved) {
        const n = Number(saved);
        if (Number.isFinite(n) && n > 0) return n;
      }
    } catch {
      // ignore
    }
    return 100;
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme) === 'dark';
    } catch {
      return false;
    }
  });

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const overridesRef = useRef(overrides);
  overridesRef.current = overrides;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bonds, JSON.stringify(bonds));
    } catch {
      // ignore
    }
  }, [bonds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.overrides, JSON.stringify(overrides));
    } catch {
      // ignore
    }
  }, [overrides]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.market, JSON.stringify(market));
    } catch {
      // ignore
    }
  }, [market]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.taxConfig, JSON.stringify(taxConfig));
    } catch {
      // ignore
    }
  }, [taxConfig]);

  useEffect(() => {
    try {
      if (syncMeta) {
        localStorage.setItem(STORAGE_KEYS.syncMeta, JSON.stringify(syncMeta));
      }
    } catch {
      // ignore
    }
  }, [syncMeta]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.positions, JSON.stringify(positions));
    } catch {
      // ignore
    }
  }, [positions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.totalCapitalWan, String(totalCapitalWan));
    } catch {
      // ignore
    }
  }, [totalCapitalWan]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  /**
   * 拉取全市场真实在市可转债实时行情：
   * - 在 Android APK (Capacitor Native) 中通过内置 CapacitorHttp 直连东财/同花顺/腾讯/集思录，无需中转服务器
   * - 在 Web 预览环境中通过本机 Express 代理 /api/cbonds/live 拉取，避免浏览器 CORS 限制
   */
  const refreshLiveMarket = useCallback(async (force = false) => {
    setIsSyncing(true);
    setSyncError(null);
    try {
      let payload: LiveMarketPayload;
      if (Capacitor.isNativePlatform()) {
        payload = await fetchLiveConvertibleMarket();
      } else {
        const res = await fetch(`/api/cbonds/live${force ? '?force=1' : ''}`);
        if (!res.ok) {
          throw new Error(`实时行情接口请求失败 (${res.status})`);
        }
        payload = (await res.json()) as LiveMarketPayload;
      }

      const currentOverrides = overridesRef.current;
      const mergedBonds = payload.bonds.map((b) => {
        const ov = currentOverrides[b.code];
        return ov ? { ...b, ...ov } : b;
      });

      setBonds((prev) => {
        // 保留用户手动录入且不在实时拉取里的自定义条目
        const liveCodes = new Set(mergedBonds.map((b) => b.code));
        const manualExtras = prev.filter(
          (b) => b.source === 'manual' && !liveCodes.has(b.code)
        );
        return [...manualExtras, ...mergedBonds];
      });

      setMarket(payload.market);
      setSyncMeta({
        fetchedAt: payload.fetchedAt,
        sourceLabel: payload.sourceLabel,
        activeCount: payload.activeCount,
      });

      // 首次加载若建仓池为空，自动选入用户策略提及的真实在市代表标的（通22转债、江山转债）便于演示风控
      setPositions((prev) => {
        if (prev.length > 0) return prev;
        const seedIds = ['live-110085', 'live-113625']
          .filter((id) => mergedBonds.some((b) => b.id === id))
          .map((bondId) => ({ bondId, lots: 500, accounts: 1 }));
        return seedIds;
      });
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : '网络请求失败，请检查网络连接后重试');
    } finally {
      setIsSyncing(false);
    }
  }, []);

  // 应用启动自动拉取一次全市场实时数据
  useEffect(() => {
    refreshLiveMarket(false);
  }, [refreshLiveMarket]);

  const upsertBond = (bond: ConvertibleBond) => {
    // 记录用户对规则⑤基本面的手动核查修正，防止下次行情刷新时被覆盖
    setOverrides((prev) => ({
      ...prev,
      [bond.code]: {
        cashFlowTrend: bond.cashFlowTrend,
        revenueScale: bond.revenueScale,
        assetBacking: bond.assetBacking,
        industryVolatility: bond.industryVolatility,
        balanceSheetRepayable: bond.balanceSheetRepayable,
        note: bond.note,
      },
    }));

    setBonds((prev) => {
      const idx = prev.findIndex((b) => b.id === bond.id || b.code === bond.code);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...bond, id: prev[idx].id };
        return next;
      }
      return [bond, ...prev];
    });
  };

  const importBonds = (incoming: ConvertibleBond[], mode: 'merge' | 'replace') => {
    if (mode === 'replace') {
      setBonds(incoming);
      return;
    }
    setBonds((prev) => {
      const map = new Map<string, ConvertibleBond>();
      prev.forEach((b) => map.set(b.code, b));
      incoming.forEach((b) => map.set(b.code, b));
      return Array.from(map.values());
    });
  };

  const deleteBond = (id: string) => {
    setBonds((prev) => prev.filter((b) => b.id !== id));
    setPositions((prev) => prev.filter((p) => p.bondId !== id));
  };

  const resetToLiveMarket = () => {
    setOverrides({});
    refreshLiveMarket(true);
  };

  const updatePosition = (bondId: string, lots: number, accounts = 1) => {
    setPositions((prev) => {
      const cleanLots = Math.max(0, Math.round(lots));
      const cleanAccounts = Math.max(1, Math.round(accounts));
      if (cleanLots === 0) {
        return prev.filter((p) => p.bondId !== bondId);
      }
      const existing = prev.find((p) => p.bondId === bondId);
      if (existing) {
        return prev.map((p) =>
          p.bondId === bondId ? { ...p, lots: cleanLots, accounts: cleanAccounts } : p
        );
      }
      return [...prev, { bondId, lots: cleanLots, accounts: cleanAccounts }];
    });
  };

  return {
    bonds,
    market,
    setMarket,
    taxConfig,
    setTaxConfig,
    positions,
    totalCapitalWan,
    setTotalCapitalWan,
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
  };
}
