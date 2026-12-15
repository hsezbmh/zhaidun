import { ConvertibleBond, MarketContext } from '../engine/strategyEngine';

export interface LiveMarketPayload {
  bonds: ConvertibleBond[];
  market: MarketContext;
  fetchedAt: string;
  sourceLabel: string;
  activeCount: number;
}

interface EastmoneyBondRow {
  SECURITY_CODE: string;
  SECUCODE?: string;
  SECURITY_NAME_ABBR: string;
  SECURITY_SHORT_NAME?: string;
  CONVERT_STOCK_CODE?: string;
  DELIST_DATE?: string | null;
  LISTING_DATE?: string | null;
  VALUE_DATE?: string | null;
  EXPIRE_DATE?: string | null;
  RATING?: string | null;
  ACTUAL_ISSUE_SCALE?: number | null;
  TRANSFER_PRICE?: number | null;
  INITIAL_TRANSFER_PRICE?: number | null;
  INTEREST_RATE_EXPLAIN?: string | null;
  REDEEM_CLAUSE?: string | null;
  IS_SELLBACK?: string | null;
  EXECUTE_PRICE_HS?: number | null;
}

interface JqkaBondRow {
  bond_code?: string;
  price?: string | number;
  issue_total?: string | number;
}

interface TencentQuote {
  price: number;
  changePct: number;
  pb: number;
  marketCapYi: number;
  isST: boolean;
}

/**
 * 从东财赎回条款/利率说明中提取到期赎回价（含最后一期利息）
 */
function parseRedemptionPrice(redeemClause?: string | null, rateExplain?: string | null): number {
  const combined = `${redeemClause || ''} ${rateExplain || ''}`;
  // 匹配 "118%(含最后一期利息)" / "109%" / "110.00%" / "赎回价格为108元"
  const patterns = [
    /面值的?\s*(1\d{2}(?:\.\d+)?)\s*%/,
    /到期赎回价格为?\s*(1\d{2}(?:\.\d+)?)\s*元/,
    /按债券面值(?:的)?\s*(1\d{2}(?:\.\d+)?)\s*%/,
    /赎回.*?为\s*(1\d{2}(?:\.\d+)?)\s*(?:%|元)/,
  ];
  for (const re of patterns) {
    const m = combined.match(re);
    if (m) {
      const val = Number.parseFloat(m[1]);
      if (Number.isFinite(val) && val >= 100 && val <= 135) {
        return val;
      }
    }
  }
  return 110;
}

/**
 * 从利率说明中解析各年票面利率数组（如 [0.2, 0.4, 0.6, 1.5, 1.8, 2.0]）
 */
function parseCouponRates(rateExplain?: string | null): number[] {
  if (!rateExplain) return [0.3, 0.5, 1.0, 1.5, 1.8, 2.0];
  const matches = Array.from(rateExplain.matchAll(/(\d+(?:\.\d+)?)\s*%/g))
    .map((m) => Number.parseFloat(m[1]))
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 8);
  if (matches.length >= 4) {
    return matches.slice(0, 6);
  }
  return [0.3, 0.5, 1.0, 1.5, 1.8, 2.0];
}

/**
 * 根据现价、到期赎回价（含最后一期利息）、未来各期票息与精确剩余年限计算到期税前年化收益率（IRR）
 */
function computePreTaxYtm(
  price: number,
  redemptionPrice: number,
  remainingYears: number,
  coupons: number[]
): number {
  if (price <= 0 || remainingYears <= 0.01) return 0;

  // 构建未来现金流（最后一期为 redemptionPrice，前面剩余整年付息取对应倒数年票息）
  const cashflows: { t: number; cf: number }[] = [];
  const fullFutureCoupons = Math.max(0, Math.ceil(remainingYears) - 1);
  const totalYears = coupons.length || 6;

  for (let i = 0; i < fullFutureCoupons; i++) {
    const t = remainingYears - (fullFutureCoupons - i);
    if (t > 0.01) {
      const couponIdx = Math.max(0, totalYears - 1 - (fullFutureCoupons - i));
      cashflows.push({ t, cf: coupons[couponIdx] ?? 1.0 });
    }
  }
  cashflows.push({ t: remainingYears, cf: redemptionPrice });

  // 仅剩最后一笔现金流：剩余 <= 1 年按中债/集思录标准单利年化，> 1 年按复利年化
  if (cashflows.length === 1) {
    const ratio = redemptionPrice / price;
    if (ratio <= 0) return 0;
    const ytm =
      remainingYears <= 1.0
        ? ((redemptionPrice - price) / price / remainingYears) * 100
        : (Math.pow(ratio, 1 / remainingYears) - 1) * 100;
    return Number(Math.max(-95, Math.min(200, ytm)).toFixed(2));
  }

  // 二分法稳定求解贴现率 r，使 sum(cf / (1+r)^t) = price
  let lo = -0.85;
  let hi = 3.0;
  for (let iter = 0; iter < 50; iter++) {
    const mid = (lo + hi) / 2;
    let pv = 0;
    for (const item of cashflows) {
      pv += item.cf / Math.pow(1 + mid, item.t);
    }
    if (pv > price) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const ytm = ((lo + hi) / 2) * 100;
  return Number(Math.max(-95, Math.min(200, ytm)).toFixed(2));
}

function getTencentSymbol(code: string, isBond: boolean): string {
  const clean = code.trim();
  if (isBond) {
    // 沪市可转债 11xxxx，深市可转债 12xxxx
    return clean.startsWith('11') ? `sh${clean}` : `sz${clean}`;
  }
  // 沪市A股 6xxxxx，深市 0xxxxx / 3xxxxx，北交所 8/4/9
  if (clean.startsWith('6')) return `sh${clean}`;
  if (clean.startsWith('0') || clean.startsWith('3')) return `sz${clean}`;
  return `bj${clean}`;
}

function parseTencentBatchResponse(rawText: string): Map<string, TencentQuote> {
  const map = new Map<string, TencentQuote>();
  const lines = rawText.split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/v_([a-z]{2}\d{6})="(.*)"/);
    if (!m) continue;
    const sym = m[1];
    const fields = m[2].split('~');
    if (fields.length < 35) continue;
    const nameRaw = fields[1] || '';
    const price = Number.parseFloat(fields[3]) || Number.parseFloat(fields[4]) || 0;
    const changePct = Number.parseFloat(fields[32]) || 0;
    const marketCapYi = Number.parseFloat(fields[45]) || 0;
    const pb = Number.parseFloat(fields[46]) || 0;
    const isST = /ST/i.test(nameRaw);
    if (price > 0) {
      map.set(sym, { price, changePct, pb, marketCapYi, isST });
    }
  }
  return map;
}

/**
 * 根据实时市场与信用评级初始化默认的基本面排雷预设（用户仍可在详情页按最新季报手动微调）
 */
function inferInitialFundamentals(params: {
  rating: string;
  ytm: number;
  isST: boolean;
  marketCapYi: number;
}): Pick<
  ConvertibleBond,
  | 'cashFlowTrend'
  | 'revenueScale'
  | 'assetBacking'
  | 'industryVolatility'
  | 'balanceSheetRepayable'
> {
  const { rating, ytm, isST, marketCapYi } = params;
  const r = rating.toUpperCase();
  const isHighGrade = r === 'AAA' || r === 'AA+' || r === 'AA';
  const isLowGrade = r.startsWith('B') || r.startsWith('C') || r === 'A-' || r === 'A';

  if (isST || ytm > 10 || r.startsWith('B') || r.startsWith('C')) {
    return {
      balanceSheetRepayable: isST || ytm > 14 ? 'distressed' : 'stretched',
      cashFlowTrend: isST || ytm > 14 ? 'negative_shrinking' : 'negative_cyclical',
      revenueScale: marketCapYi >= 80 ? 'large_stable' : 'shrinking',
      assetBacking: marketCapYi >= 50 ? 'heavy_valuable' : 'moderate',
      industryVolatility: 'high_cyclical',
    };
  }

  if (isHighGrade) {
    return {
      balanceSheetRepayable: ytm > 5 ? 'manageable' : 'strong',
      cashFlowTrend: 'positive_stable',
      revenueScale: marketCapYi >= 100 ? 'large_stable' : 'medium_stable',
      assetBacking: marketCapYi >= 80 ? 'heavy_valuable' : 'moderate',
      industryVolatility: marketCapYi >= 300 ? 'medium' : 'high_cyclical',
    };
  }

  return {
    balanceSheetRepayable: isLowGrade || ytm > 6 ? 'manageable' : 'manageable',
    cashFlowTrend: ytm > 7 ? 'negative_cyclical' : 'positive_stable',
    revenueScale: marketCapYi >= 60 ? 'large_stable' : 'medium_stable',
    assetBacking: 'moderate',
    industryVolatility: 'high_cyclical',
  };
}

/**
 * 实时拉取全市场在市可转债（东方财富档案 + 同花顺最新转股价 + 腾讯实时行情 + 集思录中位数指数）
 * 严格剔除所有已退市/未上市/不存在标的！
 */
export async function fetchLiveConvertibleMarket(): Promise<LiveMarketPayload> {
  const now = new Date();

  // 1. 并行拉取：东财全量档案（取最新500条按到期日倒序，覆盖全部在市转债）、同花顺最新转股价、集思录全市场中位数
  const emUrl =
    'https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPT_BOND_CB_LIST&columns=SECURITY_CODE,SECUCODE,SECURITY_NAME_ABBR,SECURITY_SHORT_NAME,CONVERT_STOCK_CODE,DELIST_DATE,LISTING_DATE,VALUE_DATE,EXPIRE_DATE,RATING,ACTUAL_ISSUE_SCALE,TRANSFER_PRICE,INITIAL_TRANSFER_PRICE,INTEREST_RATE_EXPLAIN,REDEEM_CLAUSE,IS_SELLBACK,EXECUTE_PRICE_HS&pageSize=500&pageNumber=1&sortColumns=EXPIRE_DATE&sortTypes=-1';
  const jqkaUrl = 'https://data.10jqka.com.cn/ipo/kzz/';
  const jslIndexUrl = 'https://www.jisilu.cn/data/cbnew/cb_index_quote/';

  const [emRes, jqkaRes, jslRes] = await Promise.all([
    fetch(emUrl),
    fetch(jqkaUrl).catch(() => null),
    fetch(jslIndexUrl, {
      headers: { Referer: 'https://www.jisilu.cn/data/cbnew/' },
    }).catch(() => null),
  ]);

  if (!emRes.ok) {
    throw new Error(`东方财富转债档案接口响应异常 (${emRes.status})`);
  }

  const emJson = (await emRes.json()) as {
    result?: { data?: EastmoneyBondRow[] };
  };
  const allRows = emJson.result?.data ?? [];

  // 严格过滤：仅保留【未退市 + 已上市 + 未到期】的真实在市转债
  const activeRows = allRows.filter((row) => {
    if (!row.SECURITY_CODE || !row.SECURITY_NAME_ABBR) return false;
    if (row.DELIST_DATE) return false;
    if (!row.LISTING_DATE || !row.EXPIRE_DATE) return false;
    const listDate = new Date(row.LISTING_DATE.replace(' ', 'T'));
    const expDate = new Date(row.EXPIRE_DATE.replace(' ', 'T'));
    if (Number.isNaN(listDate.getTime()) || Number.isNaN(expDate.getTime())) return false;
    return listDate <= now && expDate > now;
  });

  if (activeRows.length === 0) {
    throw new Error('未能获取到在市可转债清单');
  }

  // 解析同花顺最新调整后转股价映射
  const latestConvertPriceMap = new Map<string, number>();
  if (jqkaRes && jqkaRes.ok) {
    try {
      const jqkaJson = (await jqkaRes.json()) as { list?: JqkaBondRow[] };
      for (const item of jqkaJson.list ?? []) {
        if (item.bond_code && item.price) {
          const cp = Number.parseFloat(String(item.price));
          if (Number.isFinite(cp) && cp > 0) {
            latestConvertPriceMap.set(item.bond_code, cp);
          }
        }
      }
    } catch {
      // 忽略同花顺解析异常，回退东财转股价
    }
  }

  // 2. 分批并发请求腾讯实时行情（每批 60 个代码，同时拉取转债现价与正股现价/PB）
  const symbols: string[] = [];
  for (const row of activeRows) {
    symbols.push(getTencentSymbol(row.SECURITY_CODE, true));
    if (row.CONVERT_STOCK_CODE) {
      symbols.push(getTencentSymbol(row.CONVERT_STOCK_CODE, false));
    }
  }
  const uniqueSymbols = Array.from(new Set(symbols));
  const chunks: string[][] = [];
  const CHUNK_SIZE = 60;
  for (let i = 0; i < uniqueSymbols.length; i += CHUNK_SIZE) {
    chunks.push(uniqueSymbols.slice(i, i + CHUNK_SIZE));
  }

  const quoteMap = new Map<string, TencentQuote>();
  const batchTexts = await Promise.all(
    chunks.map(async (chunk) => {
      try {
        const res = await fetch(`https://qt.gtimg.cn/q=${chunk.join(',')}`);
        if (!res.ok) return '';
        return await res.text();
      } catch {
        return '';
      }
    })
  );
  for (const text of batchTexts) {
    if (!text) continue;
    const parsed = parseTencentBatchResponse(text);
    parsed.forEach((v, k) => quoteMap.set(k, v));
  }

  // 3. 拼装完整实时转债对象（过滤掉无实时行情的停牌/已摘牌标的）
  const liveBonds: ConvertibleBond[] = [];
  const livePrices: number[] = [];

  for (const row of activeRows) {
    const bondSym = getTencentSymbol(row.SECURITY_CODE, true);
    const bondQuote = quoteMap.get(bondSym);
    if (!bondQuote || bondQuote.price <= 0) continue;

    const stockSym = row.CONVERT_STOCK_CODE
      ? getTencentSymbol(row.CONVERT_STOCK_CODE, false)
      : '';
    const stockQuote = stockSym ? quoteMap.get(stockSym) : undefined;

    const [ey, em, ed] = row.EXPIRE_DATE!.slice(0, 10).split('-').map(Number);
    const nowBj = new Date(now.getTime() + 8 * 3600 * 1000);
    const todayUtc = Date.UTC(nowBj.getUTCFullYear(), nowBj.getUTCMonth(), nowBj.getUTCDate());
    const expUtc = Date.UTC(ey, em - 1, ed);
    const exactDays = Math.max(1, Math.round((expUtc - todayUtc) / (24 * 3600 * 1000)));
    const remainingYears = Math.max(0.003, Number((exactDays / 365).toFixed(3)));

    const redemptionPrice = parseRedemptionPrice(row.REDEEM_CLAUSE, row.INTEREST_RATE_EXPLAIN);
    const coupons = parseCouponRates(row.INTEREST_RATE_EXPLAIN);
    const ytm = computePreTaxYtm(bondQuote.price, redemptionPrice, remainingYears, coupons);
    // 用个人20%保守税后到期收益率估算信用风险层级，避免高赎回价临期债（如118元江山转债）因税前虚高被误标为违约高危
    const afterTaxRed = redemptionPrice - Math.max(0, redemptionPrice - 100) * 0.2;
    const estAfterTaxYtm = computePreTaxYtm(
      bondQuote.price * 1.00005,
      afterTaxRed,
      remainingYears,
      coupons.map((c) => c * 0.8)
    );

    const convertPrice =
      latestConvertPriceMap.get(row.SECURITY_CODE) ||
      row.TRANSFER_PRICE ||
      row.INITIAL_TRANSFER_PRICE ||
      10;
    const stockPrice = stockQuote?.price || 0;
    const convertValue =
      stockPrice > 0 && convertPrice > 0 ? (100 * stockPrice) / convertPrice : 0;
    const premiumRate =
      convertValue > 0
        ? Number((((bondQuote.price / convertValue) - 1) * 100).toFixed(2))
        : 0;
    const bvps =
      stockPrice > 0 && stockQuote && stockQuote.pb > 0
        ? Number((stockPrice / stockQuote.pb).toFixed(2))
        : 0;

    const rating = (row.RATING || 'AA-').trim();
    const isST = Boolean(stockQuote?.isST);
    const marketCapYi = stockQuote?.marketCapYi || 0;
    const fundamentals = inferInitialFundamentals({
      rating,
      ytm: estAfterTaxYtm,
      isST,
      marketCapYi,
    });

    const stockDisplayName = row.SECURITY_SHORT_NAME
      ? isST && !row.SECURITY_SHORT_NAME.includes('ST')
        ? `*ST${row.SECURITY_SHORT_NAME}`
        : row.SECURITY_SHORT_NAME
      : row.SECURITY_NAME_ABBR.replace(/转债|转\d+/g, '');

    livePrices.push(bondQuote.price);

    liveBonds.push({
      id: `live-${row.SECURITY_CODE}`,
      code: row.SECURITY_CODE,
      name: row.SECURITY_NAME_ABBR,
      stockName: stockDisplayName,
      industry: isST
        ? `风险警示 · 市值${marketCapYi > 0 ? `${Math.round(marketCapYi)}亿` : '--'}`
        : marketCapYi >= 200
          ? `大盘标的 · 市值${Math.round(marketCapYi)}亿`
          : marketCapYi >= 50
            ? `中盘标的 · 市值${Math.round(marketCapYi)}亿`
            : `中小盘 · 市值${marketCapYi > 0 ? `${Math.round(marketCapYi)}亿` : '--'}`,
      price: Number(bondQuote.price.toFixed(3)),
      ytm,
      remainingYears,
      redemptionPrice,
      premiumRate,
      convertPrice: Number(convertPrice.toFixed(2)),
      bvps,
      stockPrice: Number(stockPrice.toFixed(2)),
      remainingSizeYi: Number((row.ACTUAL_ISSUE_SCALE || 5).toFixed(2)),
      rating,
      coupons,
      valueDate: row.VALUE_DATE ? row.VALUE_DATE.slice(0, 10) : undefined,
      expireDate: row.EXPIRE_DATE ? row.EXPIRE_DATE.slice(0, 10) : undefined,
      hasPutClause: row.IS_SELLBACK !== '否',
      putExecutePrice:
        typeof row.EXECUTE_PRICE_HS === 'number' && row.EXECUTE_PRICE_HS >= 100
          ? row.EXECUTE_PRICE_HS
          : undefined,
      ...fundamentals,
      note: `实时数据（到期日 ${row.EXPIRE_DATE!.slice(0, 10)}，赎回价 ${redemptionPrice} 元，PB ${stockQuote?.pb ? stockQuote.pb.toFixed(2) : '--'}）。基本面与现金流请结合最新季报在下方核对。`,
      source: 'jisilu',
      updatedAt: now.toISOString().slice(0, 10),
    });
  }

  // 4. 解析全市场中位数（优先使用集思录官方全市场中位数，回退实时转债价格中位数）
  livePrices.sort((a, b) => a - b);
  const computedMedian =
    livePrices.length > 0
      ? livePrices[Math.floor(livePrices.length / 2)]
      : 126.121;

  let currentMedianPrice = Number(computedMedian.toFixed(3));
  let fetchedTimeStr = now.toISOString().replace('T', ' ').slice(0, 16);

  if (jslRes && jslRes.ok) {
    try {
      const jslJson = (await jslRes.json()) as {
        mid_price?: string | number;
        last_time?: string;
      };
      const mid = Number.parseFloat(String(jslJson.mid_price ?? ''));
      if (Number.isFinite(mid) && mid > 50 && mid < 300) {
        currentMedianPrice = Number(mid.toFixed(3));
      }
      if (jslJson.last_time) {
        fetchedTimeStr = jslJson.last_time;
      }
    } catch {
      // 回退计算中位数
    }
  }

  return {
    bonds: liveBonds,
    market: {
      currentMedianPrice,
      historicalLowMedian: 95.0,
      year2024BottomMedian: 105.0,
      updatedDate: fetchedTimeStr,
    },
    fetchedAt: fetchedTimeStr,
    sourceLabel: '东方财富 + 同花顺 + 腾讯实时行情 + 集思录中位数',
    activeCount: liveBonds.length,
  };
}
