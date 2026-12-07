import { createFileRoute } from "@tanstack/react-router";
import { Calculator } from '@/components/calculator';
import field from '@/assets/acre-fields.asset.json';

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: 'Farm Value Calculator | Acre Insights' },
    { name: 'description', content: 'Estimate extra harvest, revenue and seasonal Shamba Tracker pricing for Kenyan potato, seed potato and onion farms.' },
    { property: 'og:title', content: 'Acre Insights — Farm Value Calculator' },
    { property: 'og:description', content: 'Compare farm estimates using transparent crop, irrigation and service assumptions.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
    { property: 'og:image', content: field.url },
    { name: 'twitter:image', content: field.url },
  ] }),
  component: Calculator,
});
