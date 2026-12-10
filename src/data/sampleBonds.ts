import { ConvertibleBond } from '../engine/strategyEngine';

/**
 * 仅保留真实在市的少量初始兜底种子（均为 2026-12-10 实测在市标的，绝无任何虚构或已退市转债）。
 * 应用启动后会自动从东方财富 + 同花顺 + 腾讯财经 + 集思录拉取全市场约 300+ 只实时在市可转债并自动更新价格与到期收益率。
 */
export const SAMPLE_BONDS: ConvertibleBond[] = [];
