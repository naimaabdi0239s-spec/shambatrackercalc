import Decimal from 'decimal.js';
import { z } from 'zod';
import data from './workbook-data.json';

export const { crops, irrigations, stages, plans } = data;
export const acreageSchema = z.number().finite().min(1, 'Enter at least 1 acre.').max(10000, 'Enter no more than 10,000 acres.');
export const cropRequestSchema = z.string().trim().min(2, 'Enter your crop name.').max(80, 'Use no more than 80 characters.').regex(/^[\p{L}\p{N} '\-().]+$/u, 'Use letters, numbers, spaces or simple punctuation.');
export const inputSchema = z.object({
  crop: z.string().refine(v => crops.some(c => c.id === v), 'Select a supported crop.'),
  irrigation: z.string().refine(v => irrigations.some(i => i.id === v), 'Select an irrigation type.'),
  acres: acreageSchema,
  stage: z.string(),
  plan: z.string().refine(v => plans.some(p => p.id === v), 'Select a visit frequency.'),
}).superRefine((v, ctx) => {
  const crop = crops.find(c => c.id === v.crop);
  if (!stages.some(s => s.id === v.stage && s.group === crop?.group)) ctx.addIssue({ code: 'custom', path: ['stage'], message: 'Select a stage for this crop.' });
});
export type FarmInput = z.infer<typeof inputSchema>;
export const defaultFarm: FarmInput = { crop: 'seed', irrigation: 'drip', acres: 150, stage: 'potato-3', plan: 'weekly' };

export function roundPrice(value: Decimal.Value, increment = data.rounding) {
  if (!Number.isFinite(increment) || increment <= 0) throw new Error('Invalid rounding increment.');
  const amount = new Decimal(value);
  if (!amount.isFinite() || amount.isNegative()) throw new Error('Invalid price.');
  return amount.div(increment).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).mul(increment).toNumber();
}

export function calculateFarm(raw: FarmInput) {
  const input = inputSchema.parse(raw);
  const crop = crops.find(c => c.id === input.crop);
  const irrigation = irrigations.find(i => i.id === input.irrigation);
  const stage = stages.find(s => s.id === input.stage && s.group === crop?.group);
  const plan = plans.find(p => p.id === input.plan);
  if (!crop || !irrigation || !stage || !plan) throw new Error('Incomplete farm configuration.');
  const baseline = new Decimal(crop.average).mul(irrigation.baseline);
  const potential = new Decimal(crop.potential).mul(irrigation.potential);
  const gap = Decimal.max(0, potential.minus(baseline));
  const extraPerAcre = gap.mul(stage.share).mul(plan.share);
  const extraTonnes = extraPerAcre.mul(input.acres);
  const revenue = extraTonnes.mul(1000).mul(crop.price);
  const seasonPrice = Decimal.max(data.minimumFee, roundPrice(new Decimal(plan.rate).mul(input.acres).mul(stage.months)));
  return {
    price: crop.price, baseline: baseline.toNumber(), potential: potential.toNumber(), gap: gap.toNumber(),
    stageShare: stage.share, deliveryShare: plan.share, months: stage.months,
    extraPerAcre: extraPerAcre.toNumber(), extraTonnes: extraTonnes.toNumber(),
    revenue: revenue.toNumber(), revenueUsd: revenue.div(data.exchangeRate).toNumber(), revenuePerAcre: revenue.div(input.acres).toNumber(),
    rate: plan.rate, seasonPrice: seasonPrice.toNumber(), seasonUsd: seasonPrice.div(data.exchangeRate).toNumber(),
    seasonPerAcre: seasonPrice.div(input.acres).toNumber(), priceShare: revenue.isZero() ? 0 : seasonPrice.div(revenue).toNumber(),
    returnMultiple: seasonPrice.isZero() ? 0 : revenue.div(seasonPrice).toNumber(),
  };
}
export type FarmResult = ReturnType<typeof calculateFarm>;
export function parseAcreage(value: string) {
  if (!/^\d+(?:\.\d+)?$/.test(value.trim())) return acreageSchema.safeParse(Number.NaN);
  return acreageSchema.safeParse(Number(value));
}
export const number = (value: number, digits = 0) => new Intl.NumberFormat('en-KE', { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
export const percent = (value: number, digits = 0) => number(value * 100, digits) + '%';