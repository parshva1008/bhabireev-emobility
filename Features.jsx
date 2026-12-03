import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase, isConfigured } from './lib/supabase'

const rupees = n => `₹${Math.round(n || 0).toLocaleString('en-IN')}`

export const INSPECTION_ITEMS = ['Battery', 'Motor', 'Brakes', 'Tyres', 'Body', 'Charger']
export const INSPECTION_OPTIONS = {
  Battery: ['Excellent', 'Good', 'Average', 'Weak', 'Replaced with new'],
  Motor: ['Excellent', 'Good', 'Average', 'Needs repair', 'Repaired', 'Replaced with new'],
  Brakes: ['Good', 'Average', 'Needs service', 'Recently serviced', 'Replaced with new'],
  Tyres: ['New', 'Good', 'Average', 'Worn, needs replacement'],
  Body: ['Excellent', 'Minor scratches', 'Visible scratches or dents', 'Damaged parts', 'Repainted'],
  Charger: ['Original, working', 'Compatible, working', 'Not working', 'Not included'],
}
export const WARRANTY_PARTS = ['Battery', 'Motor', 'Controller', 'Charger', 'Battery and motor', 'Battery, motor, controller and charger']
export const WARRANTY_PERIODS = ['1 month', '3 months', '6 months', '1 year', '2 years', '3 years']

// A saved value that is not in the list (typed earlier) stays selectable, so editing never erases it.
function Choice({ label, value, options, empty, onChange }) {
  const list = value && !options.includes(value) ? [value, ...options] : options
  return <label>{label}<select value={value || ''} onChange={e => onChange(e.target.value)}><option value="">{empty}</option>{list.map(x => <option key={x}>{x}</option>)}</select></label>
}

export function ConditionFields({ data, update }) {
  const details = data.warranty_details || ''
  const [part = '', period = ''] = details.split(' · ')
  const setWarranty = (p, t) => update('warranty_details', [p, t].filter(Boolean).join(' · '))
  const partValue = WARRANTY_PERIODS.includes(part) ? '' : part
  const periodValue = WARRANTY_PERIODS.includes(part) ? part : period
  return <>
    <label>Warranty<select value={data.warranty_type || 'none'} onChange={e => { update('warranty_type', e.target.value); if (e.target.value === 'none') update('warranty_details', '') }}>{Object.entries(WARRANTY_LABELS).map(([k, text]) => <option key={k} value={k}>{text}</option>)}</select></label>
    {(data.warranty_type || 'none') !== 'none' && <>
      <Choice label="Warranty covers" value={partValue} options={WARRANTY_PARTS} empty="Select parts" onChange={p => setWarranty(p, periodValue)} />
      <Choice label="Warranty period left" value={periodValue} options={WARRANTY_PERIODS} empty="Select period" onChange={t => setWarranty(partValue, t)} />
    </>}
    {INSPECTION_ITEMS.map(item => <Choice key={item} label={`Inspection: ${item}`} value={data.inspection?.[item]} options={INSPECTION_OPTIONS[item]} empty="Not checked" onChange={v => update('inspection', { ...data.inspection, [item]: v })} />)}
  </>
}

export const WARRANTY_LABELS = { none: 'No extra warranty', seller: 'Seller warranty', company: 'Company / battery warranty remaining' }
export const DEFAULT_GUARANTEE = 'If your vehicle fails within 7 days of delivery, contact us and we will refund the amount you paid. This does not cover damage from accidents, water, misuse, or repairs or changes made by anyone else. Please return the vehicle with its charger, keys and documents.'
export const DEFAULT_PRIVACY = 'We collect the name, mobile number, email and message you send in our enquiry form, only to reply to you about our vehicles. Enquiries are stored using Supabase. Messages typed into the AI chat are processed by an AI service (OpenAI), and translation is provided by Google. Test ride and sell requests are sent through WhatsApp. We do not sell your details. To see, correct or delete your details, call or email us.'
export const DEFAULT_CALL_HOURS = ''

export function whatsappUrl(settings, message) {
  const digits = String(settings?.whatsapp_number || '9607121117').replace(/\D/g, '').replace(/^0/, '')
  return `https://wa.me/${digits.length === 10 ? '91' + digits : digits}?text=${encodeURIComponent(message)}`
}

export function WarrantyInfo({ v }) {
  const type = v.warranty_type || 'none'
  return <p className="warranty-line"><b>{WARRANTY_LABELS[type]}</b>{type !== 'none' && v.warranty_details ? `: ${v.warranty_details}` : ''}</p>
}

export function InspectionReport({ v }) {
  const done = INSPECTION_ITEMS.filter(item => v.inspection?.[item])
  if (!done.length) return null
  return <><h3>Inspection report</h3><dl className="spec-list">{done.map(item => <div key={item}><dt>{item}</dt><dd>{v.inspection[item]}</dd></div>)}</dl></>
}

export function TrustSection({ settings }) {
  const sold = Number(settings?.vehicles_sold ?? 22)
  return <section className="section container" id="guarantee">
    <div className="info-grid">
      {sold > 0 && <article className="info-card stat-card"><strong>{sold}</strong><span>vehicles sold</span></article>}
      <article className="info-card"><h3>1-week money-back guarantee</h3><p>{settings?.guarantee_text || DEFAULT_GUARANTEE}</p></article>
      <article className="info-card"><h3>Based in {settings?.location || 'Sangli, Maharashtra, India'}</h3><p>Viewing and test rides by appointment.{settings?.call_hours ? ` Call us: ${settings.call_hours}.` : ''}</p></article>
    </div>
    <h3>How buying works</h3>
    <ol className="steps"><li>Enquire</li><li>View and test ride</li><li>Check documents</li><li>Pay and get a receipt</li><li>Ownership transfer</li></ol>
    <p>Warranty differs by vehicle, so check each listing. Confirm documents and ownership transfer terms before you pay.</p>
  </section>
}

export function Reviews({ settings }) {
  const reviews = String(settings?.reviews || '').split('\n').map(line => line.split('|').map(x => x.trim())).filter(r => r[0] && r[1])
  if (!reviews.length) return null
  return <section className="section container" id="reviews"><h2>From our buyers</h2><div className="info-grid">
    {reviews.map(([name, text, photo], i) => <article className="info-card" key={i}>{photo?.startsWith('https://') && <img src={photo} alt={`Delivery to ${name}`} loading="lazy" />}<p>“{text}”</p><b>{name}</b></article>)}
  </div></section>
}

function WhatsAppForm({ settings, title, intro, fields, heading }) {
  function submit(e) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const lines = fields.map(f => `${f.label}: ${data.get(f.name) || '-'}`)
    window.open(whatsappUrl(settings, [heading, ...lines].join('\n')), '_blank', 'noopener,noreferrer')
  }
  return <form className="info-card tool-form" onSubmit={submit}><h3>{title}</h3><p>{intro}</p>
    {fields.map(({ name, label, ...input }) => <label key={name}>{label}<input name={name} maxLength="100" {...input} /></label>)}
    <button className="button button-green full">Continue on WhatsApp</button>
  </form>
}

export function RequestForms({ settings, vehicleName = '' }) {
  const today = new Date().toLocaleDateString('en-CA')
  return <section className="section container" id="test-ride"><div className="info-grid">
    <WhatsAppForm settings={settings} title="Book a test ride" intro="Pick a date and time. We will confirm on WhatsApp." heading="Test ride request" fields={[
      { name: 'name', label: 'Your name', required: true }, { name: 'vehicle', label: 'Vehicle', defaultValue: vehicleName },
      { name: 'date', label: 'Preferred date', type: 'date', min: today, required: true }, { name: 'time', label: 'Preferred time', type: 'time', required: true }]} />
    {!vehicleName && <WhatsAppForm settings={settings} title="Sell or exchange your scooter" intro="Send the details, then attach photos in WhatsApp." heading="Sell / exchange request" fields={[
      { name: 'name', label: 'Your name', required: true }, { name: 'model', label: 'Brand and model', required: true },
      { name: 'year', label: 'Year', type: 'number', min: 2000, max: 2100 }, { name: 'km', label: 'Kilometres run', type: 'number', min: 0 },
      { name: 'want', label: 'Sell or exchange?' }]} />}
  </div></section>
}

function NumberField({ label, value, onChange }) {
  return <label>{label}<input type="number" min="0" step="any" value={value} onChange={e => onChange(e.target.value)} /></label>
}

function Savings() {
  const [d, set] = useState({ km: 30, petrol: 105, mileage: 45, unit: 8, evKm: 30 })
  const field = (key, label) => <NumberField label={label} value={d[key]} onChange={v => set({ ...d, [key]: v })} />
  const monthly = Number(d.mileage) > 0 && Number(d.evKm) > 0 ? d.km * 30 * (d.petrol / d.mileage - d.unit / d.evKm) : 0
  return <div className="info-card tool-form"><h3>Petrol vs electric savings</h3>
    {field('km', 'Km per day')}{field('petrol', 'Petrol price (₹ per litre)')}{field('mileage', 'Petrol scooter mileage (km per litre)')}{field('unit', 'Electricity price (₹ per unit)')}{field('evKm', 'EV km per unit')}
    <p className="tool-result">About {rupees(monthly)} saved per month</p><small>An estimate from the figures above. Change them to match yours. Maintenance is not included.</small></div>
}

function Emi() {
  const [price, setPrice] = useState(70000), [down, setDown] = useState(20000), [rate, setRate] = useState(14), [months, setMonths] = useState(12)
  const loan = Math.max(0, price - down), r = rate / 1200, n = Number(months)
  const emi = n > 0 ? (r > 0 ? loan * r / (1 - Math.pow(1 + r, -n)) : loan / n) : 0
  return <div className="info-card tool-form"><h3>EMI calculator</h3>
    <NumberField label="Vehicle price (₹)" value={price} onChange={setPrice} /><NumberField label="Down payment (₹)" value={down} onChange={setDown} />
    <NumberField label="Interest (% per year)" value={rate} onChange={setRate} /><NumberField label="Months" value={months} onChange={setMonths} />
    <p className="tool-result">{rupees(emi)} per month</p><small>Estimate only. The lender decides the rate, fees and approval.</small></div>
}

export function Calculators({ settings }) {
  return <section className="section container" id="calculators"><h2>Work out the numbers</h2><div className="info-grid"><Savings />{settings?.show_emi && <Emi />}</div></section>
}

export function Compare({ vehicles, onRemove }) {
  if (!vehicles.length) return null
  const rows = [['Price', v => rupees(v.price)], ['Year', v => v.year], ['Km run', v => Number(v.odometer_km || 0).toLocaleString('en-IN')], ['Battery', v => v.battery_capacity || '-'], ['Claimed range', v => v.claimed_range_km ? `${v.claimed_range_km} km` : '-'], ['Condition', v => v.condition || '-'], ['Warranty', v => WARRANTY_LABELS[v.warranty_type || 'none']]]
  return <div className="compare-box" id="compare"><h3>Compare ({vehicles.length} of 3)</h3><div className="table-scroll"><table className="data-table">
    <thead><tr><th /> {vehicles.map(v => <th key={v.id}>{v.brand} {v.model}<br /><button type="button" onClick={() => onRemove(v.id)}>Remove</button></th>)}</tr></thead>
    <tbody>{rows.map(([label, get]) => <tr key={label}><th>{label}</th>{vehicles.map(v => <td key={v.id}>{get(v)}</td>)}</tr>)}</tbody></table></div></div>
}

export function VehiclePage({ settings, header, footer, samples }) {
  const { id } = useParams()
  const [v, setV] = useState(undefined), [copied, setCopied] = useState('')
  useEffect(() => {
    let alive = true
    setV(undefined)
    window.scrollTo(0, 0)
    if (!isConfigured) { setV(samples.find(x => x.id === id) || null); return }
    supabase.from('vehicles').select('*').eq('id', id).eq('published', true).eq('status', 'available').maybeSingle()
      .then(({ data }) => alive && setV(data || null))
    return () => { alive = false }
  }, [id])
  async function share() {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: `${v.brand} ${v.model}`, url })
      else { await navigator.clipboard.writeText(url); setCopied('Link copied') }
    } catch { /* visitor closed the share sheet */ }
  }
  return <>{header}<main className="section container vehicle-page"><Link to="/">← All vehicles</Link>
    {v === undefined ? <p>Loading…</p> : !v ? <h2>This vehicle is no longer available.</h2> : <>
      <h1>{v.brand} {v.model}</h1><p className="tool-result">{rupees(v.price)}</p>
      <div className="photo-grid">{(v.image_urls?.length ? v.image_urls : ['/vehicle-placeholder.svg']).map(url => <img key={url} src={url} alt={`${v.brand} ${v.model}`} />)}</div>
      <dl className="spec-list">{[['Year', v.year], ['Km run', v.odometer_km], ['Battery', v.battery_capacity], ['Claimed range (km)', v.claimed_range_km], ['Colour', v.colour], ['Condition', v.condition], ['Battery health', v.battery_health_status]].filter(([, x]) => x || x === 0).map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
      <p>{v.description}</p><WarrantyInfo v={v} /><p>{settings?.guarantee_text || DEFAULT_GUARANTEE}</p><InspectionReport v={v} />
      <div className="hero-actions"><a className="button button-green" target="_blank" rel="noopener noreferrer" href={whatsappUrl(settings, `Hello, I am interested in the ${v.brand} ${v.model} (${v.year}). ${window.location.href}`)}>Ask on WhatsApp</a><button type="button" className="button button-light" onClick={share}>Share this vehicle</button><span role="status">{copied}</span></div>
      <RequestForms settings={settings} vehicleName={`${v.brand} ${v.model}`} />
    </>}
  </main>{footer}</>
}

export function PrivacyPage({ settings, header, footer }) {
  useEffect(() => window.scrollTo(0, 0), [])
  return <>{header}<main className="section container"><h1>Privacy notice</h1><p>{settings?.privacy_notice || DEFAULT_PRIVACY}</p><p>Contact: {settings?.contact_phone} · {settings?.contact_email}</p><Link to="/">← Back to home</Link></main>{footer}</>
}

export function ExtraSettings({ settings, onSave }) {
  const [d, setD] = useState(null)
  useEffect(() => setD({
    vehicles_sold: settings.vehicles_sold ?? 22, call_hours: settings.call_hours || DEFAULT_CALL_HOURS,
    guarantee_text: settings.guarantee_text || DEFAULT_GUARANTEE, reviews: settings.reviews || '',
    privacy_notice: settings.privacy_notice || DEFAULT_PRIVACY, show_emi: Boolean(settings.show_emi),
  }), [settings])
  if (!d) return null
  const set = (k, v) => setD({ ...d, [k]: v })
  return <section className="admin-panel settings-panel"><h2>Trust and buying details</h2>
    <form className="form-grid" onSubmit={e => { e.preventDefault(); onSave({ ...d, vehicles_sold: Number(d.vehicles_sold) || 0 }) }}>
      <label>Vehicles sold<input type="number" min="0" value={d.vehicles_sold} onChange={e => set('vehicles_sold', e.target.value)} /></label>
      <label>Call timings<input value={d.call_hours} placeholder="e.g. your usual hours" onChange={e => set('call_hours', e.target.value)} /></label>
      <label className="span-2">Guarantee terms<textarea rows="4" value={d.guarantee_text} onChange={e => set('guarantee_text', e.target.value)} /></label>
      <label className="span-2">Real buyer reviews, one per line: Name | Review | photo link (optional)<textarea rows="4" value={d.reviews} onChange={e => set('reviews', e.target.value)} /></label>
      <label className="span-2">Privacy notice<textarea rows="5" value={d.privacy_notice} onChange={e => set('privacy_notice', e.target.value)} /></label>
      <label className="checkbox-label span-2"><input type="checkbox" checked={d.show_emi} onChange={e => set('show_emi', e.target.checked)} /> Show EMI calculator (only if you offer finance)</label>
      <div className="span-2 form-end"><button className="button button-green">Save these details</button></div>
    </form></section>
}
