export type CashFlowTrend = 'positive_growing' | 'positive_stable' | 'negative_cyclical' | 'negative_shrinking';
export type RevenueScale = 'large_stable' | 'medium_stable' | 'shrinking' | 'severe_decline';
export type AssetBacking = 'heavy_valuable' | 'moderate' | 'light_or_impaired';
export type IndustryVolatility = 'high_cyclical' | 'high_tech' | 'medium' | 'low_defensive';

export type RedemptionTaxMode = 'full_excess' | 'last_coupon_only';

export interface TaxFeeConfig {
  /** 个人所得税率：A股个人投资者可转债票息及到期赎回溢价部分固定 20% (0.20)，机构/免税可设为 0 */
  taxRate: number;
  /** 买入券商佣金（单位：万分之几，如 0.5 表示万0.5 = 0.005%），转债免印花税与过户费 */
  commissionBp: number;
  /** 目标保底税后年化收益率 (%)，默认 3.5%，用于反推最高买入价 */
  targetAfterTaxYtm: number;
  /** 到期赎回扣税基数：full_excess = 超面值100部分全额扣20%（保守/中登通用与集思录默认）；last_coupon_only = 仅对最后一年票面利息扣20% */
  redemptionTaxMode?: RedemptionTaxMode;
}

export const DEFAULT_TAX_FEE_CONFIG: TaxFeeConfig = {
  taxRate: 0.2,
  commissionBp: 0.5,
  targetAfterTaxYtm: 3.5,
  redemptionTaxMode: 'full_excess',
};

export interface ConvertibleBond {
  id: string;
  code: string;
  name: string;
  stockName: string;
  industry: string;
  price: number; // 转债现价 (元)
  ytm: number; // 到期税前收益率 (%)
  remainingYears: number; // 剩余年限 (年)
  redemptionPrice: number; // 到期赎回价 (元，含最后一期息)
  premiumRate: number; // 转股溢价率 (%)
  convertPrice: number; // 当前转股价 (元)
  bvps: number; // 每股净资产 (元)
  stockPrice: number; // 正股价 (元)
  remainingSizeYi: number; // 剩余规模 (亿元)
  rating: string; // 信用评级
  // 到期与回售税费精准计算所需字段
  coupons?: number[]; // 各年票面利率 (%)，如 [0.2, 0.4, 0.6, 1.5, 1.8, 2.0]
  valueDate?: string; // 起息日 YYYY-MM-DD
  expireDate?: string; // 到期日 YYYY-MM-DD
  hasPutClause?: boolean; // 是否有有条件回售条款（默认 true，最后2个计息年度触发）
  putExecutePrice?: number; // 历史/公告回售价参考
  // 第⑤条基本面与白衣骑士因子
  cashFlowTrend: CashFlowTrend;
  revenueScale: RevenueScale;
  assetBacking: AssetBacking;
  industryVolatility: IndustryVolatility;
  balanceSheetRepayable: 'strong' | 'manageable' | 'stretched' | 'distressed';
  note?: string;
  source?: 'preset' | 'jisilu' | 'manual';
  updatedAt?: string;
}

export interface TaxAdjustedYieldMetrics {
  buyFeePerBond: number; // 每张买入佣金 (元)
  effectiveBuyCost: number; // 含佣金买入成本 (元/张)
  // 到期赎回维度
  preTaxYtm: number; // 到期税前年化 (%)
  afterTaxYtm: number; // 到期税后实际年化 (%)
  redemptionTaxPerBond: number; // 到期赎回扣税 (元/张) = max(0, 赎回价-100)*taxRate
  futureCouponsPreTax: number; // 期间未来票息税前合计 (元/张，不含已含在赎回价里的最后一年)
  futureCouponsTax: number; // 期间未来票息扣税 (元/张)
  totalMaturityTax: number; // 到期总扣税额 (元/张)
  afterTaxRedemptionPrice: number; // 到期最后一次实际到手价 (元/张)
  netMaturityCashTotal: number; // 持有到期税后总回款 (含期间税后票息)
  netMaturityProfitPerBond: number; // 持有到期税后净收益 (元/张，已扣佣金与税)
  netMaturityReturnPct: number; // 持有到期税后总收益率 (%)
  // 回售维度（最后两个计息年度，通常正股连续30日<转股价70%触发）
  hasPutClause: boolean;
  inPutWindow: boolean; // 当前是否已进入最后2个计息年度回售期
  putTriggerPrice: number; // 回售触发价 = 转股价 * 70%
  isBelowPutTrigger: boolean; // 当前正股是否低于回售触发价
  accruedInterest: number; // 当前估算当期应计利息 (元/张)
  putPreTaxPrice: number; // 回售税前价 = 100 + 应计利息
  putTaxPerBond: number; // 回售利息税 = 应计利息 * taxRate
  putAfterTaxPrice: number; // 回售税后实际到手价 (元/张)
  putYearsEstimate: number; // 预计最快触发回售等待年限 (年)
  netPutProfitPerBond: number; // 回售税后净收益 (元/张，已扣佣金与税)
  netPutReturnPct: number; // 回售税后绝对收益率 (%)
  afterTaxPutYtm: number; // 回售税后估算年化收益率 (%)
  // 保底目标税后年化（默认 3.5%）反推最高买入价
  targetAfterTaxYtm: number; // 目标保底税后年化 (%)
  maxBuyPriceMaturity: number; // 持有到期保底目标税后年化的最高买入价 (元，含税与佣金)
  maturityPriceGap: number; // maxBuyPriceMaturity - 现价（>=0 表示现价已达标/便宜的元数；<0 表示偏贵）
  maturityPriceGapPct: number; // 相对现价的安全垫/需回落幅度 (%)
  isBelowTargetMaturityBuyPrice: boolean; // 当前现价是否 <= 到期保底最高买入价
  maxBuyPricePut: number | null; // 条件回售保底目标税后年化的最高买入价 (元，无回售条款为 null)
  putPriceGap: number | null; // maxBuyPricePut - 现价
  isBelowTargetPutBuyPrice: boolean; // 当前现价是否 <= 回售保底最高买入价
  // 透明度字段（用于向用户展示精确公式与口径）
  remainingDays: number; // 精确剩余自然日
  usesSimpleAnnualization: boolean; // 剩余 <=1 年单笔现金流采用中债/集思录标准单利年化
  redemptionTaxBase: number; // 到期赎回计税基数 (元)
  lastYearCoupon: number; // 最后一年票面利率 (%)
  redemptionTaxMode: RedemptionTaxMode; // 当前使用的赎回扣税口径
}

export interface MarketContext {
  currentMedianPrice: number;
  historicalLowMedian: number;
  year2024BottomMedian: number;
  updatedDate: string;
}

export type StrategyTier =
  | 'core_arbitrage'
  | 'credit_sweet_spot'
  | 'entertainment_cap'
  | 'fundamental_exclude'
  | 'watchlist_other';

export type OptionPathType =
  | 'high_premium_downward_room'
  | 'low_premium_bvps_locked'
  | 'high_premium_bvps_locked'
  | 'balanced_option';

export interface StrategyEvaluation {
  tier: StrategyTier;
  tierLabel: string;
  actionSummary: string;
  optionPath: OptionPathType;
  optionPathLabel: string;
  downwardRoomPct: number;
  isNegativeTimeValueCall: boolean;
  redemptionFloorPct: number;
  maxRecommendedLotsPerAccount: number | null;
  suggestedPortfolioWeightPct: string;
  whiteKnightScore: number;
  passedRule4Price: boolean;
  passedRule4Ytm: boolean;
  passedRule4Maturity: boolean;
  riskFlags: string[];
  positiveDrivers: string[];
  taxMetrics: TaxAdjustedYieldMetrics;
}

export interface ScreenerFilters {
  presetMode: 'rule4_strict' | 'rule3_sweetspot' | 'all' | 'entertainment_only';
  minYtm: number;
  maxYtm: number;
  minPrice: number;
  maxPrice: number;
  maxRemainingYears: number;
  excludeBadCashFlow: boolean;
  onlyWhiteKnightOrHighVol: boolean;
  searchQuery: string;
  sortBy:
    | 'ytm_desc'
    | 'ytm_asc'
    | 'put_ytm_desc'
    | 'safety_margin_desc'
    | 'price_asc'
    | 'maturity_asc'
    | 'white_knight_desc';
}

export interface PositionPlanItem {
  bondId: string;
  lots: number;
  accounts: number;
}

export const DEFAULT_MARKET_CONTEXT: MarketContext = {
  currentMedianPrice: 126.121,
  historicalLowMedian: 95.0,
  year2024BottomMedian: 105.0,
  updatedDate: '2026-12-13',
};

export const ENTERTAINMENT_MAX_LOTS_PER_ACCOUNT = 500;

/**
 * 求解现金流到期收益率 YTM (%)
 * 严格遵循中国债券市场（中债/交易所/集思录）通用标准：
 * - 剩余年限 <= 1 年且仅剩最后一笔兑付现金流：采用单利年化 (cf - cost) / cost / t
 * - 剩余年限 > 1 年或含多笔未来付息现金流：采用复利内部收益率 IRR
 */
export function solveCashflowIrr(
  cost: number,
  cashflows: { t: number; cf: number }[]
): number {
  if (cost <= 0 || cashflows.length === 0) return 0;

  if (cashflows.length === 1) {
    const { t, cf } = cashflows[0];
    if (t <= 0.005 || cf <= 0) return 0;
    const rawRate =
      t <= 1.0
        ? ((cf - cost) / cost / t) * 100
        : (Math.pow(cf / cost, 1 / t) - 1) * 100;
    return Number(Math.max(-95, Math.min(200, rawRate)).toFixed(2));
  }

  let lo = -0.88;
  let hi = 3.5;
  for (let i = 0; i < 52; i++) {
    const mid = (lo + hi) / 2;
    let pv = 0;
    for (const item of cashflows) {
      pv += item.cf / Math.pow(1 + mid, item.t);
    }
    if (pv > cost) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const irr = ((lo + hi) / 2) * 100;
  return Number(Math.max(-95, Math.min(200, irr)).toFixed(2));
}

/**
 * 按目标税后年化收益率 (%) 反推最高可买入裸价（已精确扣除买入佣金与税后现金流折现）
 * - 剩余 <= 1 年单笔现金流：与中债/集思录单利公式严格互逆 PV = cf / (1 + r * t)
 * - 其余多期现金流：采用复利折现 PV = sum(cf / (1 + r)^t)
 * 严格向下取整至 0.001 元，确保在该价格及以下买入实际税后年化 >= targetIrrPct
 */
export function computeMaxBuyPriceForTargetIrr(
  afterTaxCashflows: { t: number; cf: number }[],
  targetIrrPct: number,
  commissionRate: number
): number {
  if (afterTaxCashflows.length === 0) return 0;
  const r = targetIrrPct / 100;
  if (r <= -0.95) return 0;

  let pv = 0;
  if (afterTaxCashflows.length === 1 && afterTaxCashflows[0].t <= 1.0) {
    const { t, cf } = afterTaxCashflows[0];
    pv = cf / (1 + r * Math.max(0.005, t));
  } else {
    for (const item of afterTaxCashflows) {
      pv += item.cf / Math.pow(1 + r, Math.max(0.005, item.t));
    }
  }
  const rawMaxPrice = pv / (1 + Math.max(0, commissionRate));
  return Math.max(0, Math.floor(rawMaxPrice * 1000) / 1000);
}

/**
 * 按北京时间（UTC+8）自然日差计算精确剩余天数，与集思录 year_left (= days / 365) 完全对齐
 */
function resolveExactRemainingDaysAndYears(
  expireDate?: string,
  fallbackYears = 1
): { remainingDays: number; remainingYears: number } {
  if (expireDate && /^\d{4}-\d{2}-\d{2}/.test(expireDate)) {
    const [y, m, d] = expireDate.slice(0, 10).split('-').map(Number);
    const nowBj = new Date(Date.now() + 8 * 3600 * 1000);
    const todayUtc = Date.UTC(nowBj.getUTCFullYear(), nowBj.getUTCMonth(), nowBj.getUTCDate());
    const expUtc = Date.UTC(y, m - 1, d);
    const diffDays = Math.round((expUtc - todayUtc) / (24 * 3600 * 1000));
    if (diffDays > 0 && Math.abs(diffDays / 365 - fallbackYears) < 0.05) {
      return { remainingDays: diffDays, remainingYears: diffDays / 365 };
    }
  }
  const safeYears = Math.max(0.01, fallbackYears);
  return { remainingDays: Math.max(1, Math.round(safeYears * 365)), remainingYears: safeYears };
}

/**
 * 核心税费与实际收益计算引擎（严格遵循中国A股个人可转债到期赎回与回售扣税规则）
 * - 买入成本：现价 × (1 + 万分佣金)，免印花税与过户费
 * - 期间票息：每期票面利息按 20% 代扣个人所得税
 * - 到期赎回：默认按超出 100 元面值部分 (赎回价 - 100) 全额按 20% 扣个人所得税（支持切换仅末年票息扣税对比）
 * - 条件回售：100 元本金免税，当期应计利息按 20% 扣个人所得税
 */
export function computeAfterTaxYields(
  bond: ConvertibleBond,
  config: TaxFeeConfig = DEFAULT_TAX_FEE_CONFIG
): TaxAdjustedYieldMetrics {
  const taxRate = Math.max(0, Math.min(0.5, config.taxRate));
  const commissionRate = Math.max(0, config.commissionBp) / 10_000;
  const targetAfterTaxYtm =
    Number.isFinite(config.targetAfterTaxYtm) && config.targetAfterTaxYtm >= 0
      ? config.targetAfterTaxYtm
      : DEFAULT_TAX_FEE_CONFIG.targetAfterTaxYtm;
  const redemptionTaxMode: RedemptionTaxMode = config.redemptionTaxMode ?? 'full_excess';
  const coupons = bond.coupons && bond.coupons.length >= 4 ? bond.coupons : [0.3, 0.5, 1.0, 1.5, 1.8, 2.0];
  const { remainingDays, remainingYears } = resolveExactRemainingDaysAndYears(
    bond.expireDate,
    bond.remainingYears
  );

  const buyFeePerBond = Number((bond.price * commissionRate).toFixed(4));
  const effectiveBuyCost = bond.price + buyFeePerBond;

  // 1. 构建未来现金流（税前 & 税后）
  const fullFutureCoupons = Math.max(0, Math.ceil(remainingYears) - 1);
  const totalYears = coupons.length || 6;
  const lastYearCoupon = coupons[totalYears - 1] ?? 2.0;

  const preTaxFlows: { t: number; cf: number }[] = [];
  const afterTaxFlows: { t: number; cf: number }[] = [];

  let futureCouponsPreTax = 0;
  let futureCouponsTax = 0;

  for (let i = 0; i < fullFutureCoupons; i++) {
    const t = remainingYears - (fullFutureCoupons - i);
    if (t > 0.01) {
      const couponIdx = Math.max(0, totalYears - 1 - (fullFutureCoupons - i));
      const c = coupons[couponIdx] ?? 1.0;
      const cTax = c * taxRate;
      futureCouponsPreTax += c;
      futureCouponsTax += cTax;
      preTaxFlows.push({ t, cf: c });
      afterTaxFlows.push({ t, cf: c - cTax });
    }
  }

  // 到期赎回计税基数：默认保守取 (赎回价 - 100) 全额，或按用户切换仅对最后一年票息计税
  const redemptionExcess = Math.max(0, bond.redemptionPrice - 100);
  const redemptionTaxBase =
    redemptionTaxMode === 'last_coupon_only'
      ? Math.min(redemptionExcess, lastYearCoupon)
      : redemptionExcess;
  const redemptionTaxPerBond = Number((redemptionTaxBase * taxRate).toFixed(3));
  const afterTaxRedemptionPrice = Number((bond.redemptionPrice - redemptionTaxPerBond).toFixed(3));

  preTaxFlows.push({ t: remainingYears, cf: bond.redemptionPrice });
  afterTaxFlows.push({ t: remainingYears, cf: afterTaxRedemptionPrice });

  const usesSimpleAnnualization = afterTaxFlows.length === 1 && remainingYears <= 1.0;
  const preTaxYtm = solveCashflowIrr(bond.price, preTaxFlows);
  const afterTaxYtm = solveCashflowIrr(effectiveBuyCost, afterTaxFlows);

  const totalMaturityTax = Number((redemptionTaxPerBond + futureCouponsTax).toFixed(3));
  const netMaturityCashTotal = Number(
    (afterTaxRedemptionPrice + (futureCouponsPreTax - futureCouponsTax)).toFixed(3)
  );
  const netMaturityProfitPerBond = Number((netMaturityCashTotal - effectiveBuyCost).toFixed(3));
  const netMaturityReturnPct = Number(
    ((netMaturityProfitPerBond / effectiveBuyCost) * 100).toFixed(2)
  );

  // 2. 回售税后收益测算
  const hasPutClause = bond.hasPutClause !== false;
  const inPutWindow = hasPutClause && remainingYears <= 2.0;
  const putTriggerPrice = Number((bond.convertPrice * 0.7).toFixed(2));
  const isBelowPutTrigger =
    bond.stockPrice > 0 && putTriggerPrice > 0 && bond.stockPrice < putTriggerPrice;

  // 当前所处计息年度与应计利息估算
  const elapsedYearsInCycle = Math.max(0, totalYears - remainingYears);
  const currentYearIndex = Math.min(totalYears - 1, Math.max(0, Math.floor(elapsedYearsInCycle)));
  const currentYearCoupon = coupons[currentYearIndex] ?? 1.5;
  const yearFractionElapsed = elapsedYearsInCycle - Math.floor(elapsedYearsInCycle);
  const accruedInterest = Number((currentYearCoupon * yearFractionElapsed).toFixed(3));

  // 回售税前价：100 + 当期应计利息（若正处回售期且不足触发期，按未来预计触发时点估算额外约2个月应计利息）
  const putYearsEstimate = !hasPutClause
    ? remainingYears
    : inPutWindow
      ? isBelowPutTrigger
        ? Math.min(remainingYears, 0.16) // 已破回售线，约 30 交易日 + 申报期 ≈ 0.16 年
        : Math.min(remainingYears, 0.35) // 在回售期但未破线，按约 4 个月保守估算
      : Math.min(remainingYears, Number((remainingYears - 2.0 + 0.18).toFixed(2))); // 尚未进入最后2年

  // 估算回售执行时的应计利息（不超过当年票面利率）
  const putYearIdx = Math.min(
    totalYears - 1,
    Math.max(0, Math.floor(totalYears - Math.max(0.01, remainingYears - putYearsEstimate)))
  );
  const estAccruedAtPut = Number(
    Math.min(
      coupons[putYearIdx] ?? 1.5,
      inPutWindow
        ? accruedInterest + (coupons[putYearIdx] ?? 1.5) * Math.min(0.5, putYearsEstimate)
        : (coupons[putYearIdx] ?? 1.5) * 0.25
    ).toFixed(3)
  );

  const putPreTaxPrice = Number((100 + estAccruedAtPut).toFixed(3));
  const putTaxPerBond = Number((estAccruedAtPut * taxRate).toFixed(3));
  const putAfterTaxPrice = Number((putPreTaxPrice - putTaxPerBond).toFixed(3));

  // 若等待进入回售期超过 1 年，期间可能先收到整年税后票息
  const putFlows: { t: number; cf: number }[] = [];
  let putInterimNetCoupons = 0;
  const putFullCoupons = Math.max(0, Math.floor(putYearsEstimate));
  for (let i = 0; i < putFullCoupons; i++) {
    const t = i + 1;
    if (t < putYearsEstimate - 0.05) {
      const cIdx = Math.min(totalYears - 1, currentYearIndex + i);
      const netC = (coupons[cIdx] ?? 1.0) * (1 - taxRate);
      putInterimNetCoupons += netC;
      putFlows.push({ t, cf: netC });
    }
  }
  putFlows.push({ t: Math.max(0.08, putYearsEstimate), cf: putAfterTaxPrice });

  const netPutProfitPerBond = Number(
    (putAfterTaxPrice + putInterimNetCoupons - effectiveBuyCost).toFixed(3)
  );
  const netPutReturnPct = Number(((netPutProfitPerBond / effectiveBuyCost) * 100).toFixed(2));
  const afterTaxPutYtm = solveCashflowIrr(effectiveBuyCost, putFlows);

  // 3. 保底目标税后年化（默认 3.5%）反推最高买入价
  const maxBuyPriceMaturity = computeMaxBuyPriceForTargetIrr(
    afterTaxFlows,
    targetAfterTaxYtm,
    commissionRate
  );
  const maturityPriceGap = Number((maxBuyPriceMaturity - bond.price).toFixed(3));
  const maturityPriceGapPct =
    bond.price > 0 ? Number(((maturityPriceGap / bond.price) * 100).toFixed(2)) : 0;
  const isBelowTargetMaturityBuyPrice = bond.price <= maxBuyPriceMaturity + 0.0005;

  const maxBuyPricePut = hasPutClause
    ? computeMaxBuyPriceForTargetIrr(putFlows, targetAfterTaxYtm, commissionRate)
    : null;
  const putPriceGap =
    maxBuyPricePut !== null ? Number((maxBuyPricePut - bond.price).toFixed(3)) : null;
  const isBelowTargetPutBuyPrice =
    hasPutClause && maxBuyPricePut !== null && bond.price <= maxBuyPricePut + 0.0005;

  return {
    buyFeePerBond,
    effectiveBuyCost: Number(effectiveBuyCost.toFixed(4)),
    preTaxYtm,
    afterTaxYtm,
    redemptionTaxPerBond,
    futureCouponsPreTax: Number(futureCouponsPreTax.toFixed(3)),
    futureCouponsTax: Number(futureCouponsTax.toFixed(3)),
    totalMaturityTax,
    afterTaxRedemptionPrice,
    netMaturityCashTotal,
    netMaturityProfitPerBond,
    netMaturityReturnPct,
    hasPutClause,
    inPutWindow,
    putTriggerPrice,
    isBelowPutTrigger,
    accruedInterest,
    putPreTaxPrice,
    putTaxPerBond,
    putAfterTaxPrice,
    putYearsEstimate: Number(putYearsEstimate.toFixed(2)),
    netPutProfitPerBond,
    netPutReturnPct,
    afterTaxPutYtm,
    targetAfterTaxYtm,
    maxBuyPriceMaturity,
    maturityPriceGap,
    maturityPriceGapPct,
    isBelowTargetMaturityBuyPrice,
    maxBuyPricePut,
    putPriceGap,
    isBelowTargetPutBuyPrice,
    remainingDays,
    usesSimpleAnnualization,
    redemptionTaxBase: Number(redemptionTaxBase.toFixed(3)),
    lastYearCoupon,
    redemptionTaxMode,
  };
}

/**
 * 计算全市场水位指标（策略第①条）
 */
export function evaluateMarketPosition(ctx: MarketContext) {
  const dropTo2024Bottom = Math.max(0, ctx.currentMedianPrice - ctx.year2024BottomMedian);
  const dropToHistoricalLow = Math.max(0, ctx.currentMedianPrice - ctx.historicalLowMedian);
  const dropTo2024Pct = (dropTo2024Bottom / ctx.currentMedianPrice) * 100;
  const dropToHistPct = (dropToHistoricalLow / ctx.currentMedianPrice) * 100;

  const rangeMin = ctx.historicalLowMedian;
  const rangeMax = 135;
  const positionPct = Math.min(
    100,
    Math.max(0, ((ctx.currentMedianPrice - rangeMin) / (rangeMax - rangeMin)) * 100)
  );

  let regimeLabel = '中高位防御区间';
  let regimeAdvice =
    '全市场价格中位数距离24年大底与历史极值底仍有约20元以上回调空间，不宜追高双高转债，应通过临期正收益债的刚兑时间锚来对冲整体杀估值风险。';

  if (ctx.currentMedianPrice <= ctx.year2024BottomMedian + 3) {
    regimeLabel = '历史底部击球区';
    regimeAdvice =
      '市场中位数已贴近24年大底，整体安全边际极厚，可适当放宽期限与溢价率，积极布局双低与周期高弹性转债。';
  } else if (ctx.currentMedianPrice <= 116) {
    regimeLabel = '中性偏低性价比区';
    regimeAdvice =
      '全市场向下杀跌空间收窄，临期正收益与低价下修博弈胜率同步提升，可稳步提升仓位。';
  } else if (ctx.currentMedianPrice >= 130) {
    regimeLabel = '高位谨慎防御区';
    regimeAdvice =
      '价格中位数处于历史偏高分位，极端回调幅度可达25元以上，严守100~110元临期债底线，拒绝高溢价裸奔。';
  }

  return {
    dropTo2024Bottom,
    dropToHistoricalLow,
    dropTo2024Pct,
    dropToHistPct,
    positionPct,
    regimeLabel,
    regimeAdvice,
  };
}

/**
 * 核心五维转债套利策略评估引擎（全面采用税后实际到期/回售收益率）
 */
export function evaluateBondStrategy(
  bond: ConvertibleBond,
  taxConfig: TaxFeeConfig = DEFAULT_TAX_FEE_CONFIG
): StrategyEvaluation {
  const taxMetrics = computeAfterTaxYields(bond, taxConfig);
  const netYtm = taxMetrics.afterTaxYtm;

  const riskFlags: string[] = [];
  const positiveDrivers: string[] = [];

  // 1. 规则④三大硬筛选指标（以税后实际到期收益率 netYtm 为准！）
  const passedRule4Ytm = netYtm >= 0 && netYtm <= 5;
  const passedRule4Price = bond.price >= 100 && bond.price <= 110;
  const passedRule4Maturity = bond.remainingYears > 0 && bond.remainingYears <= 1.0;

  // 税负拖累提醒：到期赎回税超过 2 元/张时显式提示（如 118 元高赎回价债）
  if (taxMetrics.redemptionTaxPerBond >= 2.0) {
    riskFlags.push(
      `高赎回税负提示：到期赎回价 ${bond.redemptionPrice} 元，个人持至到期需扣税 ${taxMetrics.redemptionTaxPerBond.toFixed(2)} 元/张，实际到期到手 ${taxMetrics.afterTaxRedemptionPrice.toFixed(2)} 元（税前 ${taxMetrics.preTaxYtm.toFixed(2)}% → 税后 ${netYtm.toFixed(2)}%）`
    );
  }

  // 保底目标税后年化（默认 3.5%）最高买价达标提示
  if (taxMetrics.isBelowTargetMaturityBuyPrice) {
    positiveDrivers.push(
      `现价 ${bond.price.toFixed(3)} 元低于保底 ${taxMetrics.targetAfterTaxYtm}% 税后年化最高买价 ${taxMetrics.maxBuyPriceMaturity.toFixed(2)} 元（安全垫 +${Math.max(0, taxMetrics.maturityPriceGap).toFixed(2)} 元）`
    );
  }

  // 回售套利亮点提醒（当已进入回售期且跌破回售触发价且税后回售正收益）
  if (taxMetrics.inPutWindow && taxMetrics.isBelowPutTrigger && taxMetrics.netPutProfitPerBond > 0) {
    positiveDrivers.push(
      `触发回售博弈条件：正股(${bond.stockPrice.toFixed(2)})低于70%回售线(${taxMetrics.putTriggerPrice.toFixed(2)})，税后回售到手约 ${taxMetrics.putAfterTaxPrice.toFixed(2)} 元，扣税费后净赚 ${taxMetrics.netPutProfitPerBond.toFixed(2)} 元/张 (+${taxMetrics.netPutReturnPct.toFixed(2)}%)`
    );
  }

  // 2. 下修空间测算（受每股净资产 BVPS 封底约束）
  const downwardRoomPct =
    bond.convertPrice > 0 && bond.bvps > 0
      ? ((bond.convertPrice - Math.max(0, bond.bvps)) / bond.convertPrice) * 100
      : 0;
  const hasDownwardRoom = downwardRoomPct >= 15;
  const bvpsLocked = bond.bvps > 0 && downwardRoomPct < 10;

  let optionPath: OptionPathType = 'balanced_option';
  let optionPathLabel = '常规温和期权结构';

  if (bond.premiumRate >= 30 && hasDownwardRoom) {
    optionPath = 'high_premium_downward_room';
    optionPathLabel = '高溢价 + 具备下修空间（博弈主动下修促转股）';
    positiveDrivers.push(
      `转股价(${bond.convertPrice.toFixed(2)})高于净资产(${bond.bvps.toFixed(2)})，具备约 ${downwardRoomPct.toFixed(1)}% 下修空间`
    );
  } else if (bond.premiumRate < 28 && bvpsLocked) {
    optionPath = 'low_premium_bvps_locked';
    optionPathLabel = '低溢价 + 下修被净资产封死（正股反弹直连弹性）';
    positiveDrivers.push(
      `溢价率仅 ${bond.premiumRate.toFixed(1)}%，虽无下修空间但股性活跃，正股走强可直接拉动转债`
    );
  } else if (bond.premiumRate >= 30 && bvpsLocked) {
    optionPath = 'high_premium_bvps_locked';
    optionPathLabel = '高溢价且下修被净资产封死（纯债兑付为主，期权弹性弱）';
    riskFlags.push('高溢价且转股价受每股净资产封死，缺乏下修催化，主要博弈到期还本');
  } else {
    optionPath = 'balanced_option';
    optionPathLabel = `溢价率 ${bond.premiumRate.toFixed(1)}%，下修缓冲 ${Math.max(0, downwardRoomPct).toFixed(1)}%`;
  }

  // 3. 税后到期赎回价保护测算（规则②）
  const redemptionFloorPct = taxMetrics.netMaturityReturnPct;
  if (bond.remainingYears <= 1.0 && netYtm > 0) {
    positiveDrivers.push(
      `剩余 ${bond.remainingYears.toFixed(2)} 年到期，税后实际到手 ${taxMetrics.afterTaxRedemptionPrice.toFixed(2)} 元（税后年化 +${netYtm.toFixed(2)}%）`
    );
  } else if (bond.remainingYears <= 1.8 && netYtm > 0) {
    positiveDrivers.push(
      `剩余 ${bond.remainingYears.toFixed(2)} 年临近兑付窗口，税后到期年化 +${netYtm.toFixed(2)}%`
    );
  }

  // 4. 规则⑤：排雷与白衣骑士评分
  let whiteKnightScore = 0;

  if (bond.cashFlowTrend === 'positive_growing') {
    whiteKnightScore += 30;
    positiveDrivers.push('经营性现金流为正且持续改善，内生造血稳健');
  } else if (bond.cashFlowTrend === 'positive_stable') {
    whiteKnightScore += 24;
    positiveDrivers.push('经营性现金流为正且平稳，基本面无失血风险');
  } else if (bond.cashFlowTrend === 'negative_cyclical') {
    whiteKnightScore += 10;
    riskFlags.push('周期底部经营性现金流阶段性承压，需核查在手货币资金');
  } else {
    whiteKnightScore += 0;
    riskFlags.push('触及第⑤条排雷红线：经营性现金流为负且持续萎缩');
  }

  if (bond.revenueScale === 'large_stable') {
    whiteKnightScore += 25;
    positiveDrivers.push('营收体量较大且未萎缩，具备“白衣骑士”兜底价值');
  } else if (bond.revenueScale === 'medium_stable') {
    whiteKnightScore += 18;
  } else if (bond.revenueScale === 'shrinking') {
    whiteKnightScore += 8;
    riskFlags.push('主营营收处于收缩通道，需警惕经营基本面持续恶化');
  } else {
    whiteKnightScore += 0;
    riskFlags.push('触及第⑤条排雷红线：营收严重萎缩，丧失白衣骑士救援吸引力');
  }

  if (bond.assetBacking === 'heavy_valuable') {
    whiteKnightScore += 25;
    positiveDrivers.push('具备真实厂房/设备或牌照重资产底价，遇困易获并购重组救援');
  } else if (bond.assetBacking === 'moderate') {
    whiteKnightScore += 14;
  } else {
    whiteKnightScore += 4;
    riskFlags.push('轻资产或资产减值严重，违约情形下缺乏重资产变现托底');
  }

  if (bond.industryVolatility === 'high_cyclical') {
    whiteKnightScore += 20;
    positiveDrivers.push('高波动周期行业属性，放大免费看涨期权的向上爆发弹性');
  } else if (bond.industryVolatility === 'high_tech') {
    whiteKnightScore += 18;
    positiveDrivers.push('高弹性成长/科技赛道，正股波动利于触发转股或情绪溢价');
  } else if (bond.industryVolatility === 'medium') {
    whiteKnightScore += 12;
  } else {
    whiteKnightScore += 6;
  }

  // 5. 偿债能力校验
  const repayable = bond.balanceSheetRepayable === 'strong' || bond.balanceSheetRepayable === 'manageable';
  const severeFundamentalFailure =
    (bond.cashFlowTrend === 'negative_shrinking' && bond.revenueScale === 'severe_decline') ||
    (bond.balanceSheetRepayable === 'distressed' && bond.assetBacking === 'light_or_impaired');

  if (bond.balanceSheetRepayable === 'distressed') {
    riskFlags.push('资产负债表高度紧张，存在实质性到期兑付违约或展期风险');
  } else if (bond.balanceSheetRepayable === 'stretched') {
    riskFlags.push('偿债资金偏紧，需依赖再融资、下修转股或白衣骑士纾困');
  } else {
    positiveDrivers.push('资产负债表可覆盖到期还本（或努努力还得起），刚兑置信度高');
  }

  // 6. 负时间价值看涨期权判定（以税后正收益 netYtm > 0 为前提！）
  const isNegativeTimeValueCall =
    netYtm > 0 &&
    netYtm <= 10 &&
    bond.price <= 112 &&
    repayable &&
    optionPath !== 'high_premium_bvps_locked';

  // 7. 最终策略分级（税后实际 YTM > 10% 同样严格触发 500 张红线！）
  let tier: StrategyTier;
  let tierLabel: string;
  let actionSummary: string;
  let maxRecommendedLotsPerAccount: number | null = null;
  let suggestedPortfolioWeightPct = '观望';

  if (netYtm > 10) {
    tier = 'entertainment_cap';
    tierLabel = '娱乐仓警戒（高违约定价）';
    maxRecommendedLotsPerAccount = ENTERTAINMENT_MAX_LOTS_PER_ACCOUNT;
    suggestedPortfolioWeightPct = '单户 ≤ 500张（娱乐仓）';
    riskFlags.unshift(
      `税后实际到期年化高达 ${netYtm.toFixed(2)}% > 10%（税前 ${taxMetrics.preTaxYtm.toFixed(2)}%），市场已计入到期还不起钱的违约风险`
    );
    actionSummary =
      '严禁大体量介入！属于高违约定价区（如闻泰/美锦/三房类），若博弈超跌或回售反转，单户严格封顶 500 张娱乐即可。';
  } else if (
    severeFundamentalFailure ||
    (bond.cashFlowTrend === 'negative_shrinking' && bond.assetBacking !== 'heavy_valuable')
  ) {
    tier = 'fundamental_exclude';
    tierLabel = '基本面排雷剔除';
    maxRecommendedLotsPerAccount = 0;
    suggestedPortfolioWeightPct = '0%（建议回避）';
    actionSummary =
      '经营性现金流为负且持续萎缩，且缺乏重资产/白衣骑士托底价值，依据规则⑤直接回避。';
  } else if (
    passedRule4Ytm &&
    passedRule4Price &&
    passedRule4Maturity &&
    repayable &&
    bond.cashFlowTrend !== 'negative_shrinking' &&
    optionPath !== 'high_premium_bvps_locked'
  ) {
    tier = 'core_arbitrage';
    tierLabel = '核心套利池（规则④税后达标）';
    maxRecommendedLotsPerAccount = null;
    suggestedPortfolioWeightPct = '8% ~ 15%（可作主力底仓）';
    actionSummary = `扣税费后仍享 +${netYtm.toFixed(2)}% 实际年化正收益（1年内到期 + 100~110元 + 可偿债），真正构成“时间价值为负的看涨期权”。`;
  } else if (
    netYtm >= 2 &&
    netYtm <= 10 &&
    bond.price <= 115 &&
    bond.balanceSheetRepayable !== 'distressed' &&
    (repayable || (bond.assetBacking === 'heavy_valuable' && bond.revenueScale === 'large_stable'))
  ) {
    tier = 'credit_sweet_spot';
    tierLabel = '高性价比博弈池（税后2~10%）';
    maxRecommendedLotsPerAccount = null;
    suggestedPortfolioWeightPct = '4% ~ 8%（分散配置）';
    actionSummary = `扣除 20% 个人税与佣金后实际年化 +${netYtm.toFixed(2)}%，质地略有瑕疵但偿债可控或具重资产托底，适合多只分散摊大饼。`;
  } else {
    tier = 'watchlist_other';
    tierLabel = '观察区（待条件触发）';
    maxRecommendedLotsPerAccount = null;
    suggestedPortfolioWeightPct = '0% ~ 3%（暂作观察）';
    if (netYtm < 0) {
      riskFlags.push(
        `扣税费后到期实际年化为负 (${netYtm.toFixed(2)}%，税前 ${taxMetrics.preTaxYtm.toFixed(2)}%)，存在到期税后亏本风险`
      );
    }
    if (bond.price > 110) {
      riskFlags.push(`现价 ${bond.price.toFixed(2)} 元超出 100~110 元安全击球带`);
    }
    if (bond.remainingYears > 1) {
      riskFlags.push(`剩余期限 ${bond.remainingYears.toFixed(2)} 年超过 1 年临期窗口`);
    }
    actionSummary =
      '按税后实际收益测算暂未同时满足 100~110 元、0~5% 税后正收益与 1 年内临期条件，建议放入观察池。';
  }

  return {
    tier,
    tierLabel,
    actionSummary,
    optionPath,
    optionPathLabel,
    downwardRoomPct,
    isNegativeTimeValueCall,
    redemptionFloorPct,
    maxRecommendedLotsPerAccount,
    suggestedPortfolioWeightPct,
    whiteKnightScore,
    passedRule4Price,
    passedRule4Ytm,
    passedRule4Maturity,
    riskFlags,
    positiveDrivers,
    taxMetrics,
  };
}

/**
 * 解析集思录粘贴文本（支持 Tab 分隔或逗号 CSV，兼容表头自动识别）
 */
export function parseJisiluText(raw: string): { bonds: ConvertibleBond[]; errors: string[] } {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const bonds: ConvertibleBond[] = [];
  const errors: string[] = [];

  if (lines.length === 0) {
    return { bonds, errors: ['未检测到可解析的数据行'] };
  }

  const parseNum = (val: string | undefined, fallback = 0): number => {
    if (!val) return fallback;
    const cleaned = val.replace(/[%元亿元年,，\s]/g, '');
    const n = Number.parseFloat(cleaned);
    return Number.isFinite(n) ? n : fallback;
  };

  lines.forEach((line, idx) => {
    if (line.includes('代码') && (line.includes('转债') || line.includes('现价') || line.includes('收益率'))) {
      return;
    }

    const cols = line.includes('\t')
      ? line.split('\t').map((c) => c.trim())
      : line.split(/[,，]/).map((c) => c.trim());

    if (cols.length < 5) {
      errors.push(`第 ${idx + 1} 行字段不足（至少需包含：代码、名称、现价、到期收益率、剩余年限）`);
      return;
    }

    const code = cols[0].replace(/[^0-9A-Za-z]/g, '') || `CB${Date.now()}${idx}`;
    const name = cols[1] || `未命名转债${idx + 1}`;
    const price = parseNum(cols[2], 105);
    const ytm = parseNum(cols[3], 2.5);
    const remainingYears = parseNum(cols[4], 0.8);
    const premiumRate = parseNum(cols[5], 35);
    const convertPrice = parseNum(cols[6], 10);
    const bvps = parseNum(cols[7], 6);
    const industry = cols[8] || '周期制造';
    const redemptionPrice = parseNum(cols[9], 110);

    if (price <= 0) {
      errors.push(`第 ${idx + 1} 行（${name}）现价无效`);
      return;
    }

    bonds.push({
      id: `jisilu-${code}-${Date.now()}-${idx}`,
      code,
      name,
      stockName: name.replace(/转债|转\d+/g, ''),
      industry,
      price,
      ytm,
      remainingYears: Math.max(0.05, remainingYears),
      redemptionPrice: redemptionPrice >= 100 ? redemptionPrice : 110,
      premiumRate,
      convertPrice: convertPrice > 0 ? convertPrice : 10,
      bvps: bvps >= 0 ? bvps : 5,
      stockPrice:
        convertPrice > 0
          ? Number(((convertPrice * (price / 100)) / (1 + premiumRate / 100)).toFixed(2))
          : 8,
      remainingSizeYi: 10,
      rating: ytm > 10 ? 'A+' : ytm > 5 ? 'AA-' : 'AA',
      hasPutClause: true,
      cashFlowTrend: ytm > 10 ? 'negative_cyclical' : 'positive_stable',
      revenueScale: 'large_stable',
      assetBacking: 'heavy_valuable',
      industryVolatility: 'high_cyclical',
      balanceSheetRepayable: ytm > 10 ? 'stretched' : 'manageable',
      note: '由集思录数据导入，请按规则⑤核对最新财报现金流与资产负债表',
      source: 'jisilu',
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  });

  return { bonds, errors };
}
