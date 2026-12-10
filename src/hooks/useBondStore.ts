import { useEffect, useState } from 'react';
import { SAMPLE_BONDS } from '../data/sampleBonds';
import {
  ConvertibleBond,
  DEFAULT_MARKET_CONTEXT,
  MarketContext,
  PositionPlanItem,
} from '../engine/strategyEngine';

const STORAGE_KEYS = {
  bonds: 'cbond_shield_bonds_v1',
  market: 'cbond_shield_market_v1',
  positions: 'cbond_shield_positions_v1',
  totalCapitalWan: 'cbond_shield_capital_wan_v1',
  theme: 'cbond_shield_theme_v1',
};

const DEFAULT_POSITIONS: PositionPlanItem[] = [
  { bondId: 'bond-tong22', lots: 1200, accounts: 1 },
  { bondId: 'bond-jiangshan', lots: 900, accounts: 1 },
  { bondId: 'bond-jingke-ref', lots: 1000, accounts: 1 },
  { bondId: 'bond-wentai', lots: 500, accounts: 1 },
];

export function useBondStore() {
  const [bonds, setBonds] = useState<ConvertibleBond[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.bonds);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return SAMPLE_BONDS;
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
    return DEFAULT_POSITIONS;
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
    return 100; // 默认 100 万元组合测算
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bonds, JSON.stringify(bonds));
    } catch {
      // ignore
    }
  }, [bonds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.market, JSON.stringify(market));
    } catch {
      // ignore
    }
  }, [market]);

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

  const upsertBond = (bond: ConvertibleBond) => {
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

  const resetToSamples = () => {
    setBonds(SAMPLE_BONDS);
    setMarket(DEFAULT_MARKET_CONTEXT);
    setPositions(DEFAULT_POSITIONS);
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
    positions,
    totalCapitalWan,
    setTotalCapitalWan,
    darkMode,
    setDarkMode,
    upsertBond,
    importBonds,
    deleteBond,
    resetToSamples,
    updatePosition,
  };
}
