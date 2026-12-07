import { z } from 'zod';
import { cropRequestSchema } from './engine';

export const estimateEmail = 'sales@acre-insights.com';
export function estimateMailto(cropName: string) {
  const crop = cropRequestSchema.parse(cropName);
  const email = z.email().parse(estimateEmail);
  return `mailto:${email}?subject=${encodeURIComponent(`Farm estimate request: ${crop}`)}&body=${encodeURIComponent(`Hello Acre Insights,\n\nI'd like an estimate for ${crop}.\n\nFarm size (acres):\nIrrigation type:\nCurrent crop stage:\nPreferred visit frequency:\nFarm location:\n\nThank you.`)}`;
}