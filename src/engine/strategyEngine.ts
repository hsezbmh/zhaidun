export type CashFlowTrend = 'positive_growing' | 'positive_stable' | 'negative_cyclical' | 'negative_shrinking';
export type RevenueScale = 'large_stable' | 'medium_stable' | 'shrinking' | 'severe_decline';
export type AssetBacking = 'heavy_valuable' | 'moderate' | 'light_or_impaired';
export type IndustryVolatility = 'high_cyclical' | 'high_tech' | 'medium' | 'low_defensive';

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

export interface MarketContext {
  currentMedianPrice: number; // 当前全市场转债价格中位数，默认 126.121
  historicalLowMedian: number; // 历史最低中位数，默认 95
  year2024BottomMedian: number; // 24年大底中位数，默认 105
  updatedDate: string;
}

export type StrategyTier =
  | 'core_arbitrage'      // 规则④核心区：0~5% YTM, 100~110元, <=1年, 偿债可控 + 期权路径清晰
  | 'credit_sweet_spot'   // 规则③性价比区：2~10% YTM，质地略有瑕疵但能还债（如通22、江山）
  | 'entertainment_cap'   // 规则③高危娱乐区：>10% YTM（如闻泰、美锦、三房），强制单户<=500张
  | 'fundamental_exclude' // 规则⑤基本面排雷剔除：现金流负且萎缩 / 偿债极度困难且无白衣骑士
  | 'watchlist_other';    // 不满足临期/价格/负收益率条件，暂作观察

export type OptionPathType =
  | 'high_premium_downward_room' // 溢价率高 + 具备下修空间（转股价显著高于每股净资产）
  | 'low_premium_bvps_locked'    // 溢价率本身不高 + 下修被净资产封死（正股弹性直连）
  | 'high_premium_bvps_locked'   // 溢价率高但下修被净资产封死（期权弹性偏弱）
  | 'balanced_option';           // 常规温和弹性

export interface StrategyEvaluation {
  tier: StrategyTier;
  tierLabel: string;
  actionSummary: string;
  optionPath: OptionPathType;
  optionPathLabel: string;
  downwardRoomPct: number; // 下修空间 = (转股价 - 每股净资产) / 转股价 * 100%
  isNegativeTimeValueCall: boolean; // 是否构成“时间价值为负的看涨期权”
  redemptionFloorPct: number; // 相对到期赎回价的绝对差额空间 (%)
  maxRecommendedLotsPerAccount: number | null; // 单户张数上限（>10% YTM强制500张）
  suggestedPortfolioWeightPct: string; // 建议单只仓位占比
  whiteKnightScore: number; // 0~100 仅基于规则⑤四个透明因子的结构化评分
  passedRule4Price: boolean;
  passedRule4Ytm: boolean;
  passedRule4Maturity: boolean;
  riskFlags: string[];
  positiveDrivers: string[];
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
  sortBy: 'ytm_desc' | 'ytm_asc' | 'price_asc' | 'maturity_asc' | 'white_knight_desc';
}

export interface PositionPlanItem {
  bondId: string;
  lots: number; // 持有/计划买入张数 (10张=1手，1张面值100元)
  accounts: number; // 使用账户数（用于校验单户500张红线）
}

export const DEFAULT_MARKET_CONTEXT: MarketContext = {
  currentMedianPrice: 126.121,
  historicalLowMedian: 95.0,
  year2024BottomMedian: 105.0,
  updatedDate: '2026-12-09',
};

export const ENTERTAINMENT_MAX_LOTS_PER_ACCOUNT = 500;

/**
 * 计算全市场水位指标（策略第①条）
 */
export function evaluateMarketPosition(ctx: MarketContext) {
  const dropTo2024Bottom = Math.max(0, ctx.currentMedianPrice - ctx.year2024BottomMedian);
  const dropToHistoricalLow = Math.max(0, ctx.currentMedianPrice - ctx.historicalLowMedian);
  const dropTo2024Pct = (dropTo2024Bottom / ctx.currentMedianPrice) * 100;
  const dropToHistPct = (dropToHistoricalLow / ctx.currentMedianPrice) * 100;

  // 相对 95 ~ 135 区间的水位百分比
  const rangeMin = ctx.historicalLowMedian;
  const rangeMax = 135;
  const positionPct = Math.min(100, Math.max(0, ((ctx.currentMedianPrice - rangeMin) / (rangeMax - rangeMin)) * 100));

  let regimeLabel = '中高位防御区间';
  let regimeAdvice = '全市场价格中位数距离24年大底与历史极值底仍有约20元以上回调空间，不宜追高双高转债，应通过临期正收益债的刚兑时间锚来对冲整体杀估值风险。';

  if (ctx.currentMedianPrice <= ctx.year2024BottomMedian + 3) {
    regimeLabel = '历史底部击球区';
    regimeAdvice = '市场中位数已贴近24年大底，整体安全边际极厚，可适当放宽期限与溢价率，积极布局双低与周期高弹性转债。';
  } else if (ctx.currentMedianPrice <= 116) {
    regimeLabel = '中性偏低性价比区';
    regimeAdvice = '全市场向下杀跌空间收窄，临期正收益与低价下修博弈胜率同步提升，可稳步提升仓位。';
  } else if (ctx.currentMedianPrice >= 130) {
    regimeLabel = '高位谨慎防御区';
    regimeAdvice = '价格中位数处于历史偏高分位，极端回调幅度可达25元以上，严守100~110元临期债底线，拒绝高溢价裸奔。';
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
 * 核心五维转债套利策略评估引擎（完整实现策略 ①②③④⑤ 条逻辑）
 */
export function evaluateBondStrategy(bond: ConvertibleBond): StrategyEvaluation {
  const riskFlags: string[] = [];
  const positiveDrivers: string[] = [];

  // 1. 规则④三大硬筛选指标
  const passedRule4Ytm = bond.ytm >= 0 && bond.ytm <= 5;
  const passedRule4Price = bond.price >= 100 && bond.price <= 110;
  const passedRule4Maturity = bond.remainingYears > 0 && bond.remainingYears <= 1.0;

  // 2. 下修空间测算（受每股净资产 BVPS 封底约束）
  const downwardRoomPct =
    bond.convertPrice > 0
      ? ((bond.convertPrice - Math.max(0, bond.bvps)) / bond.convertPrice) * 100
      : 0;
  const hasDownwardRoom = downwardRoomPct >= 15; // 转股价高于每股净资产15%以上视为具备有效下修空间
  const bvpsLocked = downwardRoomPct < 10; // 转股价贴近或低于净资产，下修被净资产封死

  // 判定期权博弈路径（规则④核心）
  let optionPath: OptionPathType = 'balanced_option';
  let optionPathLabel = '常规温和期权结构';

  if (bond.premiumRate >= 30 && hasDownwardRoom) {
    optionPath = 'high_premium_downward_room';
    optionPathLabel = '高溢价 + 具备下修空间（博弈主动下修促转股）';
    positiveDrivers.push(`转股价(${bond.convertPrice.toFixed(2)})高于净资产(${bond.bvps.toFixed(2)})，具备约 ${downwardRoomPct.toFixed(1)}% 下修空间`);
  } else if (bond.premiumRate < 28 && bvpsLocked) {
    optionPath = 'low_premium_bvps_locked';
    optionPathLabel = '低溢价 + 下修被净资产封死（正股反弹直连弹性）';
    positiveDrivers.push(`溢价率仅 ${bond.premiumRate.toFixed(1)}%，虽无下修空间但股性活跃，正股走强可直接拉动转债`);
  } else if (bond.premiumRate >= 30 && bvpsLocked) {
    optionPath = 'high_premium_bvps_locked';
    optionPathLabel = '高溢价且下修被净资产封死（纯债兑付为主，期权弹性弱）';
    riskFlags.push('高溢价且转股价受每股净资产封死，缺乏下修催化，主要博弈到期还本');
  } else {
    optionPath = 'balanced_option';
    optionPathLabel = `溢价率 ${bond.premiumRate.toFixed(1)}%，下修缓冲 ${Math.max(0, downwardRoomPct).toFixed(1)}%`;
  }

  // 3. 到期赎回价保护测算（规则②）
  const redemptionFloorPct = ((bond.redemptionPrice - bond.price) / bond.price) * 100;
  if (bond.remainingYears <= 1.0 && bond.ytm > 0) {
    positiveDrivers.push(`剩余仅 ${bond.remainingYears.toFixed(2)} 年到期，赎回价 ${bond.redemptionPrice.toFixed(1)} 元提供明确时间收敛锚`);
  } else if (bond.remainingYears <= 1.8 && bond.ytm > 0) {
    positiveDrivers.push(`剩余 ${bond.remainingYears.toFixed(2)} 年临近兑付窗口，债底保护逐步增强`);
  }

  // 4. 规则⑤：排雷与白衣骑士质量打分（完全透明的四维加权）
  let whiteKnightScore = 0;

  // 4a. 经营性现金流 (0~30分)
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

  // 4b. 营收体量与稳定性 (0~25分)
  if (bond.revenueScale === 'large_stable') {
    whiteKnightScore += 25;
    positiveDrivers.push('营收体量较大且未萎缩，具备区域/产业重要性及“白衣骑士”兜底价值');
  } else if (bond.revenueScale === 'medium_stable') {
    whiteKnightScore += 18;
  } else if (bond.revenueScale === 'shrinking') {
    whiteKnightScore += 8;
    riskFlags.push('主营营收处于收缩通道，需警惕经营基本面持续恶化');
  } else {
    whiteKnightScore += 0;
    riskFlags.push('触及第⑤条排雷红线：营收严重萎缩，丧失白衣骑士救援吸引力');
  }

  // 4c. 重资产/设备资产价值 (0~25分)
  if (bond.assetBacking === 'heavy_valuable') {
    whiteKnightScore += 25;
    positiveDrivers.push('具备真实厂房/设备或牌照重资产底价，即使遇困也易获并购重组救援');
  } else if (bond.assetBacking === 'moderate') {
    whiteKnightScore += 14;
  } else {
    whiteKnightScore += 4;
    riskFlags.push('轻资产或资产减值严重，违约情形下缺乏重资产变现托底');
  }

  // 4d. 行业波动率 (0~20分)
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

  // 5. 偿债能力校验（规则②③④）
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

  // 6. 负时间价值看涨期权判定（规则④灵魂）
  const isNegativeTimeValueCall =
    bond.ytm > 0 &&
    bond.ytm <= 10 &&
    bond.price <= 112 &&
    repayable &&
    (optionPath === 'high_premium_downward_room' || optionPath === 'low_premium_bvps_locked' || optionPath === 'balanced_option');

  // 7. 最终策略分级（严格遵循规则③④⑤优先级）
  let tier: StrategyTier;
  let tierLabel: string;
  let actionSummary: string;
  let maxRecommendedLotsPerAccount: number | null = null;
  let suggestedPortfolioWeightPct = '观望';

  if (bond.ytm > 10) {
    // 规则③绝对红线：到期年化收益率 > 10% 隐含显著违约风险，严禁大体量介入，单户上限500张
    tier = 'entertainment_cap';
    tierLabel = '娱乐仓警戒（YTM>10%）';
    maxRecommendedLotsPerAccount = ENTERTAINMENT_MAX_LOTS_PER_ACCOUNT;
    suggestedPortfolioWeightPct = '单户 ≤ 500张（娱乐仓）';
    riskFlags.unshift(`到期收益率达 ${bond.ytm.toFixed(2)}%（超过10%信用警界线），市场已计入到期还不起钱的违约风险`);
    actionSummary =
      '严禁大体量介入！属于高违约定价区（如闻泰/美锦/三房类），若博弈超跌反弹或反转，单户严格封顶 500 张娱乐即可。';
  } else if (severeFundamentalFailure || (bond.cashFlowTrend === 'negative_shrinking' && bond.assetBacking !== 'heavy_valuable')) {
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
    tierLabel = '核心套利池（规则④标准）';
    maxRecommendedLotsPerAccount = null;
    suggestedPortfolioWeightPct = '8% ~ 15%（可作主力底仓）';
    actionSummary =
      '完美契合规则④：1年内到期 + 100~110元 + 0~5%正收益 + 可偿债，等价于“时间价值为负的看涨期权”，攻守兼备。';
  } else if (
    bond.ytm >= 2 &&
    bond.ytm <= 10 &&
    bond.price <= 115 &&
    bond.balanceSheetRepayable !== 'distressed' &&
    (repayable || (bond.assetBacking === 'heavy_valuable' && bond.revenueScale === 'large_stable'))
  ) {
    tier = 'credit_sweet_spot';
    tierLabel = '高性价比博弈池（2~10% YTM）';
    maxRecommendedLotsPerAccount = null;
    suggestedPortfolioWeightPct = '4% ~ 8%（分散配置）';
    actionSummary =
      '契合规则③与⑤：企业质地略有瑕疵但偿债能力相对可控或具重资产/白衣骑士托底，2~10%正收益提供厚实安全垫，适合多只分散摊大饼。';
  } else {
    tier = 'watchlist_other';
    tierLabel = '观察区（待条件触发）';
    maxRecommendedLotsPerAccount = null;
    suggestedPortfolioWeightPct = '0% ~ 3%（暂作观察）';
    if (bond.ytm < 0) {
      riskFlags.push(`当前到期收益率为负 (${bond.ytm.toFixed(2)}%)，缺少到期保底正收益保护`);
    }
    if (bond.price > 110) {
      riskFlags.push(`现价 ${bond.price.toFixed(2)} 元超出 100~110 元安全击球带`);
    }
    if (bond.remainingYears > 1) {
      riskFlags.push(`剩余期限 ${bond.remainingYears.toFixed(2)} 年超过 1 年临期窗口，估值波动暴露更长`);
    }
    actionSummary =
      '暂未同时满足 100~110 元、0~5% 正收益与 1 年内临期条件，建议放入观察池等待价格回落或临期窗口到来。';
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
    // 跳过表头行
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
      stockPrice: convertPrice > 0 ? Number(((convertPrice * (price / 100)) / (1 + premiumRate / 100)).toFixed(2)) : 8,
      remainingSizeYi: 10,
      rating: ytm > 10 ? 'A+' : ytm > 5 ? 'AA-' : 'AA',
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
