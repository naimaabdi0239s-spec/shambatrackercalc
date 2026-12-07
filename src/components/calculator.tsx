import { useState } from 'react';
import { ArrowLeft, ArrowUpRight, BarChart3, Check, Clock3, Info, Leaf, Mail, Plus, RotateCcw, ShieldCheck, Sprout, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { calculateFarm, crops, irrigations, stages, plans, defaultFarm, number, percent, parseAcreage, cropRequestSchema, type FarmInput, type FarmResult } from '@/lib/calculator/engine';
import { estimateEmail, estimateMailto } from '@/lib/calculator/request';
import field from '@/assets/acre-fields.asset.json';

type Snapshot = { id: number; input: FarmInput; result: FarmResult };

function YieldChart({ result }: { result: FarmResult }) {
  const scale = 230 / result.potential;
  return <section className="yield-section">
    <h3>Your harvest potential</h3><p>Estimated yield · tonnes per acre</p>
    <svg className="yield-chart" viewBox="0 0 450 136" role="img" aria-label={`Typical yield ${number(result.baseline, 2)}, with service ${number(result.baseline + result.extraPerAcre, 2)}, perfect management ${number(result.potential, 2)} tonnes per acre`}>
      <line x1="132" x2="132" y1="7" y2="120" className="chart-axis" />
      <text x="0" y="30" className="chart-label">Typical today</text><rect x="132" y="14" width={result.baseline * scale} height="23" rx="3" className="chart-baseline" /><text x={140 + result.baseline * scale} y="30" className="chart-value">{number(result.baseline, 2)}</text>
      <text x="0" y="71" className="chart-label">With Shamba Tracker</text><rect x="132" y="55" width={result.baseline * scale} height="23" rx="3" className="chart-baseline" /><rect x={132 + result.baseline * scale} y="55" width={result.extraPerAcre * scale} height="23" rx="2" className="chart-extra" /><text x={140 + (result.baseline + result.extraPerAcre) * scale} y="71" className="chart-value">{number(result.baseline + result.extraPerAcre, 2)}</text>
      <text x="0" y="112" className="chart-label">Perfect management</text><rect x="132" y="96" width="230" height="23" rx="3" className="chart-potential" /><text x="370" y="112" className="chart-value">{number(result.potential, 2)}</text>
    </svg>
    <div className="chart-legend"><span className="legend">Typical yield</span><span className="legend extra">Extra harvest</span><span className="legend potential">Potential yield</span></div>
  </section>;
}

function Breakdown({ result: r, acres }: { result: FarmResult; acres: number }) {
  return <section className="breakdown"><h3>Behind the estimate</h3><p>The workbook assumptions, made transparent.</p>
    <details open><summary>Extra harvest & revenue</summary><dl>
      <div><dt>Yield gap per acre</dt><dd>{number(r.potential, 2)} − {number(r.baseline, 2)} = {number(r.gap, 2)} t</dd></div>
      <div><dt>Gap closable at this stage</dt><dd>{percent(r.stageShare)}</dd></div>
      <div><dt>Delivered by visit frequency</dt><dd>{percent(r.deliveryShare)}</dd></div>
      <div><dt>Crop price assumption</dt><dd>KES {number(r.price)} / kg</dd></div>
    </dl><div className="formula-line">{number(r.gap, 2)} t × {percent(r.stageShare)} × {percent(r.deliveryShare)} × {number(acres, 2)} acres = {number(r.extraTonnes, 2)} extra tonnes<br />{number(r.extraTonnes, 2)} t × 1,000 kg × KES {number(r.price)} = KES {number(r.revenue)}</div></details>
    <details><summary>Season price</summary><dl><div><dt>Rate per acre / month</dt><dd>KES {number(r.rate)}</dd></div><div><dt>Service remaining</dt><dd>{number(r.months, 1)} months</dd></div><div><dt>Minimum season fee</dt><dd>KES 15,000</dd></div><div><dt>Rounding</dt><dd>Nearest KES 100</dd></div><div><dt>Season price per acre</dt><dd>KES {number(r.seasonPerAcre)}</dd></div><div><dt>Price / extra revenue</dt><dd>{percent(r.priceShare, 1)}</dd></div></dl><div className="formula-line">KES {number(r.rate)} × {number(acres, 2)} acres × {number(r.months, 1)} months, rounded, with a KES 15,000 minimum.</div></details>
  </section>;
}

function Comparison({ snapshots, onLoad, onDelete }: { snapshots: Snapshot[]; onLoad: (s: Snapshot) => void; onDelete: (id: number) => void }) {
  if (!snapshots.length) return <div className="comparison-empty"><BarChart3 size={35} /><h3>No saved estimates yet</h3><p>Saved farm estimates will appear here for comparison.</p></div>;
  const rows: { label: string; value: (s: Snapshot) => string; emphasis?: boolean }[] = [
    { label: 'Extra harvest / acre', value: s => `${number(s.result.extraPerAcre, 2)} t` },
    { label: 'Extra harvest · farm', value: s => `${number(s.result.extraTonnes, 2)} t` },
    { label: 'Extra revenue', value: s => `KES ${number(s.result.revenue)}`, emphasis: true },
    { label: 'Season price', value: s => `KES ${number(s.result.seasonPrice)}`, emphasis: true },
    { label: 'Revenue per KES spent', value: s => `${number(s.result.returnMultiple, 1)}×` },
    { label: 'Service remaining', value: s => `${number(s.result.months, 1)} months` },
  ];
  return <div className="comparison-scroll"><table className="comparison-table"><thead><tr><th>Farm estimates</th>{snapshots.map((s, index) => <th key={s.id}><div className="flex items-center justify-between gap-2"><span>Estimate {index + 1}</span><Button variant="ghost" size="icon" aria-label={`Delete estimate ${index + 1}`} title="Remove estimate" onClick={() => onDelete(s.id)}><Trash2 /></Button></div>{crops.find(c => c.id === s.input.crop)?.name}<p>{number(s.input.acres, 2)} acres · {irrigations.find(i => i.id === s.input.irrigation)?.name}<br />{stages.find(st => st.id === s.input.stage)?.name}<br />{plans.find(p => p.id === s.input.plan)?.short}</p><Button variant="outline" size="sm" onClick={() => onLoad(s)}><RotateCcw />Load estimate</Button></th>)}</tr></thead><tbody>{rows.map(row => <tr key={row.label} className={row.emphasis ? 'emphasis-row' : ''}><td>{row.label}</td>{snapshots.map(s => <td key={s.id}>{row.value(s)}</td>)}</tr>)}</tbody></table></div>;
}

export function Calculator() {
  const [farm, setFarm] = useState<FarmInput>(defaultFarm);
  const [acreText, setAcreText] = useState(String(defaultFarm.acres));
  const [otherCrop, setOtherCrop] = useState(false);
  const [cropName, setCropName] = useState('');
  const [view, setView] = useState<'calculator' | 'compare'>('calculator');
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [saved, setSaved] = useState(false);
  const acreage = parseAcreage(acreText);
  const currentCrop = crops.find(c => c.id === farm.crop);
  const availableStages = stages.filter(s => s.group === currentCrop?.group);
  const stage = availableStages.find(s => s.id === farm.stage);
  const plan = plans.find(p => p.id === farm.plan);
  const result = !otherCrop && acreage.success ? calculateFarm({ ...farm, acres: acreage.data }) : null;
  const request = cropRequestSchema.safeParse(cropName);
  const update = (values: Partial<FarmInput>) => { setFarm(f => ({ ...f, ...values })); setSaved(false); };
  const selectCrop = (id: string) => {
    const c = crops.find(c => c.id === id);
    const firstStage = stages.find(s => s.group === c?.group);
    if (!c || !firstStage) return;
    const keepStage = stages.some(s => s.id === farm.stage && s.group === c.group);
    update({ crop: id, stage: keepStage ? farm.stage : firstStage.id }); setOtherCrop(false);
  };
  const save = () => { if (!result || !acreage.success) return; setSnapshots(s => [...s, { id: Date.now(), input: { ...farm, acres: acreage.data }, result }]); setSaved(true); };
  const reset = () => { setFarm(defaultFarm); setAcreText(String(defaultFarm.acres)); setOtherCrop(false); setSaved(false); };
  return <>
    <header className="site-header page-width"><div className="wordmark"><span className="brand-icon"><Sprout /></span><span>acre insights<span className="text-primary">.</span></span></div><div className="header-label"><ShieldCheck /><span>Built for Kenyan farms</span></div></header>
    <section className="field-banner"><img src={field.url} alt="Green potato and onion fields in the Kenyan highlands" /><div className="banner-copy page-width"><span className="eyebrow">Shamba Tracker · Farm value calculator</span><h1>Acre Insights</h1><p>See what better crop insights could add to your farm.</p></div></section>
    <main className="workspace page-width"><div className="workspace-heading"><div><h2>Your farm. Its potential.</h2><p>Estimated extra harvest, revenue and the cost of your season.</p></div><div className="view-switch" aria-label="Calculator views"><Button variant="ghost" size="sm" className={view === 'calculator' ? 'view-active' : ''} onClick={() => setView('calculator')}><Leaf />Calculator</Button><Button variant="ghost" size="sm" className={view === 'compare' ? 'view-active' : ''} onClick={() => setView('compare')}><BarChart3 />Compare{snapshots.length > 0 && ` (${snapshots.length})`}</Button></div></div>
    {view === 'compare' ? <><Button variant="ghost" size="sm" className="mb-4" onClick={() => setView('calculator')}><ArrowLeft />Back to calculator</Button><Comparison snapshots={snapshots} onDelete={id => setSnapshots(s => s.filter(x => x.id !== id))} onLoad={s => { setFarm(s.input); setAcreText(String(s.input.acres)); setOtherCrop(false); setSaved(false); setView('calculator'); }} /></> : <>
    <div className="calculator-grid"><section className="farm-inputs"><div className="section-title"><h3><Sprout />Tell us about your shamba</h3><Button variant="ghost" size="icon" title="Reset farm inputs" aria-label="Reset farm inputs" onClick={reset}><RotateCcw /></Button></div>
    <div className="field-group"><div className="field-label">Crop</div><div className="choice-row" role="group" aria-label="Crop">{crops.map(c => <Button key={c.id} variant="outline" className={`choice ${!otherCrop && farm.crop === c.id ? 'choice-selected' : ''}`} aria-pressed={!otherCrop && farm.crop === c.id} onClick={() => selectCrop(c.id)}>{c.name === 'Potato (ware)' ? 'Potato' : c.name === 'Potato (seed)' ? 'Seed potato' : 'Onion'}</Button>)}<Button variant="outline" className={`choice other-choice ${otherCrop ? 'choice-selected' : ''}`} aria-pressed={otherCrop} onClick={() => { setOtherCrop(true); setSaved(false); }}><Plus />Another crop</Button></div></div>
    {otherCrop ? <div className="other-crop-field"><label htmlFor="other-crop">What crop do you grow?</label><Input id="other-crop" value={cropName} maxLength={80} placeholder="e.g. Maize" onChange={e => setCropName(e.target.value)} />{cropName && !request.success && <p className="error-text">{request.error.issues[0]?.message}</p>}</div> : <>
    <div className="field-group"><div className="field-label">Irrigation</div><div className="choice-row" role="group" aria-label="Irrigation">{irrigations.map(i => <Button key={i.id} variant="outline" className={`choice ${farm.irrigation === i.id ? 'choice-selected' : ''}`} aria-pressed={farm.irrigation === i.id} onClick={() => update({ irrigation: i.id })}>{i.name}</Button>)}</div></div>
    <div className="field-group"><label className="field-label" htmlFor="farm-acres">Farm size<div className="acre-control"><Input id="farm-acres" aria-label="Farm size in acres" type="text" inputMode="decimal" value={acreText} maxLength={12} aria-invalid={!acreage.success} onChange={e => { setAcreText(e.target.value); setSaved(false); }} /><span>acres</span></div></label><Slider aria-label="Farm size slider" min={1} max={10000} step={1} value={[acreage.success ? acreage.data : 1]} onValueChange={v => { const a = v[0]; if (a === undefined) return; setAcreText(String(a)); setSaved(false); }} /><div className="slider-labels"><span>1 acre</span><span>10,000 acres</span></div>{!acreage.success && <p className="error-text">Enter a farm size between 1 and 10,000 acres.</p>}</div>
    <div className="field-group"><label className="field-label" htmlFor="farm-stage">Current crop stage</label><select className="stage-select" id="farm-stage" value={farm.stage} onChange={e => update({ stage: e.target.value })}>{availableStages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select><div className="stage-track" aria-hidden="true">{availableStages.map((s, i) => <span key={s.id} className={i <= availableStages.findIndex(s => s.id === farm.stage) ? 'complete' : ''} />)}</div><p className="stage-note"><Clock3 size={12} />{stage?.timing} · {stage?.months} months of service left</p></div>
    <div className="field-group"><div className="field-label">Visit frequency</div><div className="choice-row" role="group" aria-label="Visit frequency">{plans.map(p => <Button key={p.id} variant="outline" className={`choice ${farm.plan === p.id ? 'choice-selected' : ''}`} aria-pressed={farm.plan === p.id} onClick={() => update({ plan: p.id })}>{p.short}</Button>)}</div><p className="frequency-note">{plan?.description}</p></div></>}
    </section>
    {otherCrop ? <section className="results empty-results"><Mail size={32} /><span className="eyebrow">A crop-specific estimate</span><h3>Growing something else?</h3><p>Our current estimates cover potatoes, seed potatoes and onions. Email us for an estimate for your crop.</p>{request.success ? <Button asChild className="save-button"><a href={estimateMailto(request.data)}><Mail />Email us for an estimate<ArrowUpRight /></a></Button> : <Button className="save-button" disabled><Mail />Email us for an estimate</Button>}<p>{estimateEmail}</p></section> : result ? <section className="results" aria-live="polite" aria-atomic="true"><span className="eyebrow">What this could add to your farm</span><span className="estimate-badge"><Info size={12} />Estimated, not guaranteed</span><div className="harvest-value">+{number(result.extraTonnes, 1)} <span>t</span></div><p className="result-description">extra harvest · {number(result.extraPerAcre, 2)} tonnes per acre</p><div className="revenue-value">KES {result.revenue >= 1000000 ? `${number(result.revenue / 1000000, 2)} million` : number(result.revenue)}</div><p className="result-description">extra revenue · about USD {number(result.revenueUsd)}</p><p className="return-line">For every <strong>KES 1</strong> spent, about <strong>KES {number(result.returnMultiple, 1)}</strong> in extra revenue.<br />Gross revenue, not net profit.</p><div className="price-block"><div className="eyebrow">Your season price</div><div className="price-row"><strong>KES {number(result.seasonPrice)}</strong><span>USD {number(result.seasonUsd)}</span></div><p className="price-detail">{number(acreage.success ? acreage.data : farm.acres, 2)} acres · {number(result.months, 1)} months · KES {number(result.rate)} / acre / month</p><Button className="save-button" disabled={saved} onClick={save}>{saved ? <Check /> : <Plus />}{saved ? 'Estimate saved' : 'Save for comparison'}</Button></div></section> : <section className="results empty-results"><Info size={30} /><h3>A little more about your farm</h3><p>Enter a valid farm size to see your estimated harvest, revenue and season price.</p></section>}
    </div>{result && <div className="secondary-grid"><YieldChart result={result} /><Breakdown result={result} acres={acreage.success ? acreage.data : farm.acres} /></div>}
    </>}
    <details className="assumptions-section"><summary>Our assumptions & sources</summary><div className="assumption-grid"><div><strong>Crop prices & yields</strong><p>Potato: KES 70/kg; seed potato: KES 84/kg, both based on 50 kg bags. Typical yield: 4 t/acre; perfect yield: 10 t/acre. Onion: KES 50/kg, 6 t/acre typical and 15 t/acre perfect.</p></div><div><strong>Water, stage & visits</strong><p>Rain-fed multipliers: 0.85 baseline / 0.80 potential; furrow/sprinkler: 1 / 1; drip: 1.05 / 1.10. Stage shares are multiplied by delivery shares of 40%, 60% or 80%. These are Acre estimates.</p></div><div><strong>Pricing & currency</strong><p>Monthly rates: KES 200, 350 or 500 per acre. KES 15,000 minimum per season, rounded to the nearest KES 100. Currency conversion uses an assumed KES 129 per USD, not a live exchange rate.</p></div></div><p className="text-xs text-muted-foreground leading-relaxed">Source: Shamba Tracker Value and Pricing v3, Kenyan public crop data and Acre assumptions. Yield references include KALRO, FoodBusiness MEA and Farmers Trend. Bag weights, onion yields and delivery factors remain estimates.</p></details>
    <div className="disclaimer"><Info /><span>All values are estimates from public Kenyan data and Acre assumptions, not a guarantee of harvest or revenue. Service price is not deducted from extra revenue. Comparisons are kept for this session only.</span></div>
    </main><footer className="site-footer page-width"><span>© {new Date().getFullYear()} Acre Insights · Shamba Tracker</span><a href={`mailto:${estimateEmail}`} className="hover:text-primary">{estimateEmail}</a></footer>
  </>;
}