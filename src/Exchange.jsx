import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, Camera, CheckCircle2, Lock, RefreshCw } from 'lucide-react'
import { isConfigured, requireSupabase } from './lib/supabase'

/* ------------------------------------------------------------------ */
/* CONFIG – edit these two lists to change models or photo steps       */
/* ------------------------------------------------------------------ */

// Supported brands and model-specific battery/colour choices.
// Lists reflect official India model pages/specifications available in Dec 2026.
// Availability and names vary by model year; every list includes an Other option.
export const EXCHANGE_CATALOG = {
  Ather: {
    '450S': { batteries: ['2.9 kWh', '3.7 kWh'], colours: ['Cosmic Black', 'Hyper Sand', 'Stealth Blue', 'True Red', 'Still White'] },
    '450X': { batteries: ['2.9 kWh', '3.7 kWh'], colours: ['Hyper Sand', 'Stealth Blue', 'True Red', 'Cosmic Black', 'Space Grey', 'Still White', 'Lunar Grey'] },
    '450 Apex': { batteries: ['3.7 kWh'], colours: ['Indium Blue', 'True Red', 'Other / not listed'] },
    'Rizta S': { batteries: ['2.9 kWh', '3.7 kWh'], colours: ['Terracotta Red', 'Deccan Grey', 'Siachen White', 'Pangong Blue'] },
    'Rizta Z': { batteries: ['2.9 kWh', '3.7 kWh'], colours: ['Terracotta Red', 'Deccan Grey', 'Siachen White', 'Pangong Blue', 'Alphonso Yellow', 'Cardamom Green'] },
    '450 (older generation)': { batteries: ['1.3 kWh', '2.4 kWh', '2.9 kWh', 'Not sure'], colours: ['White', 'Grey', 'Green', 'Other / not listed'] },
    '450 Plus (older generation)': { batteries: ['2.9 kWh', 'Not sure'], colours: ['White', 'Grey', 'Green', 'Other / not listed'] },
    'Other / older Ather model': { batteries: ['Not sure'], colours: ['Other / not listed'] },
  },
  Ola: {
    'S1 Pro+': { batteries: ['4 kWh', '5.2 kWh'], colours: ['Passion Red', 'Jet Black', 'Porcelain White', 'Midnight Blue', 'Stellar Blue', 'Coral Glam', 'Industrial Silver', 'Other / not listed'] },
    'S1 Pro': { batteries: ['3 kWh', '4 kWh'], colours: ['Jet Black', 'Porcelain White', 'Stellar Blue', 'Midnight Blue', 'Coral Glam', 'Industrial Silver', 'Other / not listed'] },
    'S1 X+': { batteries: ['4 kWh', '5.2 kWh'], colours: ['Jet Black', 'Porcelain White', 'Stellar Blue', 'Midnight Blue', 'Coral Glam', 'Industrial Silver', 'Other / not listed'] },
    'S1 X': { batteries: ['2 kWh', '3 kWh', '4 kWh'], colours: ['Jet Black', 'Porcelain White', 'Stellar Blue', 'Midnight Blue', 'Coral Glam', 'Industrial Silver', 'Other / not listed'] },
    'S1 Air': { batteries: ['3 kWh', '4 kWh'], colours: ['Coral Glam', 'Jet Black', 'Porcelain White', 'Stellar Blue', 'Midnight Blue', 'Other / not listed'] },
    'S1 Pro (Gen 2 / older)': { batteries: ['3 kWh', '4 kWh'], colours: ['Jet Black', 'Porcelain White', 'Stellar Blue', 'Midnight Blue', 'Coral Glam', 'Other / not listed'] },
    'S1 X (Gen 2 / older)': { batteries: ['2 kWh', '3 kWh', '4 kWh'], colours: ['Jet Black', 'Porcelain White', 'Stellar Blue', 'Midnight Blue', 'Other / not listed'] },
    'S1 (older generation)': { batteries: ['2.98 kWh', 'Not sure'], colours: ['White', 'Black', 'Red', 'Blue', 'Other / not listed'] },
    'Other / older Ola model': { batteries: ['Not sure'], colours: ['Other / not listed'] },
  },
  Chetak: {
    'Chetak 3501': { batteries: ['3.5 kWh'], colours: ['Pista Green', 'Hazelnut', 'Indigo Metallic', 'Brooklyn Black', 'Matte Scarlett Red'] },
    'Chetak 3502': { batteries: ['3.5 kWh'], colours: ['Indigo Metallic', 'Brooklyn Black', 'Matte Charcoal Grey', 'Cyber White'] },
    'Chetak 3503': { batteries: ['3.5 kWh'], colours: ['Brooklyn Black', 'Matt Grey', 'Indigo Blue', 'Cyber White'] },
    'Chetak 3001': { batteries: ['3.0 kWh'], colours: ['Brooklyn Black', 'Racing Red', 'Azure Blue', 'Lime Yellow', 'Cyber White'] },
    'Chetak 2501': { batteries: ['2.5 kWh'], colours: ['Brooklyn Black', 'Racing Red', 'Azure Blue', 'Lime Yellow', 'Cyber White'] },
    'Chetak 2903': { batteries: ['2.9 kWh', 'Not sure'], colours: ['Brooklyn Black', 'Indigo Blue', 'Other / not listed'] },
    'Chetak Urbane (older)': { batteries: ['2.9 kWh', '3.0 kWh', 'Not sure'], colours: ['Coarse Grey', 'Cyber White', 'Brooklyn Black', 'Indigo Metallic', 'Other / not listed'] },
    'Chetak Premium (older)': { batteries: ['3.0 kWh', '3.2 kWh', 'Not sure'], colours: ['Hazelnut', 'Indigo Metallic', 'Brooklyn Black', 'Matte Caribbean Blue', 'Matte Coarse Grey', 'Satin Black', 'Other / not listed'] },
    'Other / older Chetak model': { batteries: ['Not sure'], colours: ['Other / not listed'] },
  },
  TVS: {
    'iQube 2.2 kWh': { batteries: ['2.2 kWh'], colours: ['Pearl White', 'Walnut Brown', 'Other / not listed'] },
    'iQube 2.3 kWh': { batteries: ['2.3 kWh'], colours: ['Pearl White', 'Walnut Brown', 'Titanium Grey', 'Other / not listed'] },
    'iQube 3.1 kWh': { batteries: ['3.1 kWh'], colours: ['Pearl White', 'Shining Red', 'Titanium Grey Glossy', 'Other / not listed'] },
    'iQube 3.4 kWh': { batteries: ['3.4 kWh'], colours: ['Mercury Grey Glossy', 'Mint Blue', 'Copper Bronze Glossy', 'Other / not listed'] },
    'iQube 3.5 kWh': { batteries: ['3.5 kWh'], colours: ['Walnut Brown', 'Titanium Grey', 'Pearl White', 'Starlight Blue-Beige', 'Copper Bronze-Beige', 'Other / not listed'] },
    'iQube S': { batteries: ['3.4 kWh', '4.7 kWh'], colours: ['Copper Bronze Matte', 'Coral Sand Glossy', 'Titanium Grey Matte', 'Starlight Blue Glossy', 'Other / not listed'] },
    'iQube ST': { batteries: ['3.4 kWh', '5.1 kWh', '5.3 kWh'], colours: ['Copper Bronze Matte', 'Coral Sand Grey', 'Titanium Grey Matte', 'Starlight Blue Glossy', 'Other / not listed'] },
    'iQube MillionR Edition': { batteries: ['3.5 kWh'], colours: ['Aurora Green', 'Other / not listed'] },
    'TVS X': { batteries: ['4.44 kWh'], colours: ['Titanium Grey', 'Other / not listed'] },
    'Other / older TVS model': { batteries: ['Not sure'], colours: ['Other / not listed'] },
  },
  Bajaj: {
    'Chetak 3501 (Bajaj)': { batteries: ['3.5 kWh'], colours: ['Pista Green', 'Hazelnut', 'Indigo Metallic', 'Brooklyn Black', 'Matte Scarlett Red'] },
    'Chetak 3502 (Bajaj)': { batteries: ['3.5 kWh'], colours: ['Indigo Metallic', 'Brooklyn Black', 'Matte Charcoal Grey', 'Cyber White'] },
    'Chetak 3503 (Bajaj)': { batteries: ['3.5 kWh'], colours: ['Brooklyn Black', 'Matt Grey', 'Indigo Blue', 'Cyber White'] },
    'Chetak 3001 (Bajaj)': { batteries: ['3.0 kWh'], colours: ['Brooklyn Black', 'Racing Red', 'Azure Blue', 'Lime Yellow', 'Cyber White'] },
    'Chetak 2501 (Bajaj)': { batteries: ['2.5 kWh'], colours: ['Brooklyn Black', 'Racing Red', 'Azure Blue', 'Lime Yellow', 'Cyber White'] },
    'Other / older Bajaj EV': { batteries: ['Not sure'], colours: ['Other / not listed'] },
  },
  Hero: {
    'VIDA VX2 Go': { batteries: ['2.2 kWh', '3.1 kWh', '3.4 kWh'], colours: ['Matte Giallo Lime', 'Nexus Blue', 'Matt Inspired White', 'Pearl Red', 'Pearl Black', 'Metallic Matt Gun Metal Grey', 'Other / not listed'] },
    'VIDA VX2 Plus': { batteries: ['3.4 kWh', '4.4 kWh'], colours: ['Matte Giallo Lime', 'Nexus Blue', 'Matt Inspired White', 'Pearl Red', 'Pearl Black', 'Autumn Orange', 'Metallic Matt Gun Metal Grey', 'Other / not listed'] },
    'VIDA V2 Lite': { batteries: ['2.2 kWh', 'Not sure'], colours: ['Matte Abrax Orange', 'Matte White', 'Matte Cyan', 'Matte Nexus Blue', 'Glossy Sports Red', 'Glossy Black', 'Other / not listed'] },
    'VIDA V2 Plus': { batteries: ['3.44 kWh', 'Not sure'], colours: ['Matte Abrax Orange', 'Matte White', 'Matte Cyan', 'Glossy Sports Red', 'Glossy Black', 'Other / not listed'] },
    'VIDA V2 Pro': { batteries: ['3.94 kWh', 'Not sure'], colours: ['Matte Abrax Orange', 'Matte White', 'Matte Cyan', 'Matte Nexus Blue', 'Glossy Sports Red', 'Glossy Black', 'Other / not listed'] },
    'VIDA V1 Lite (older)': { batteries: ['2.2 kWh', 'Not sure'], colours: ['Matte White', 'Matte Cyan', 'Matte Nexus Blue', 'Glossy Sports Red', 'Glossy Black', 'Other / not listed'] },
    'VIDA V1 Plus (older)': { batteries: ['3.44 kWh', 'Not sure'], colours: ['Matte Abrax Orange', 'Matte White', 'Matte Cyan', 'Glossy Sports Red', 'Glossy Black', 'Other / not listed'] },
    'VIDA V1 Pro (older)': { batteries: ['3.94 kWh', 'Not sure'], colours: ['Matte Abrax Orange', 'Matte White', 'Matte Cyan', 'Matte Nexus Blue', 'Glossy Sports Red', 'Glossy Black', 'Other / not listed'] },
    'Hero Electric Optima': { batteries: ['Not sure'], colours: ['White', 'Grey', 'Red', 'Blue', 'Other / not listed'] },
    'Hero Electric NYX': { batteries: ['Not sure'], colours: ['White', 'Grey', 'Red', 'Other / not listed'] },
    'Hero Electric Photon': { batteries: ['Not sure'], colours: ['White', 'Grey', 'Black', 'Other / not listed'] },
    'Other / older Hero model': { batteries: ['Not sure'], colours: ['Other / not listed'] },
  },
}

export const EXCHANGE_BRANDS = Object.keys(EXCHANGE_CATALOG)
const OTHER = 'Other / not listed'

// Photos are taken in THIS order. Each step unlocks after the previous one.
export const PHOTO_STEPS = [
  { key: 'front_tyre', title: 'Front tyre', hint: 'Close-up of the front tyre – tread and sidewall clearly visible.' },
  { key: 'rear_tyre', title: 'Rear tyre', hint: 'Close-up of the rear tyre – tread and sidewall clearly visible.' },
  { key: 'front', title: 'Front view', hint: 'Stand 2–3 m away. Whole scooter in frame, headlight facing the camera.' },
  { key: 'side', title: 'Side view', hint: 'Full side profile of the scooter, from handle to tail.' },
  { key: 'rear', title: 'Rear view', hint: 'Stand 2–3 m behind. Tail light and number plate area in frame.' },
]

const BUCKET = 'exchange-photos'

/* Resize + compress so mobile camera photos (5–10 MB) upload quickly */
async function compressImage(file, maxDim = 1600, quality = 0.82) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', quality))
    return blob || file
  } catch {
    return file
  }
}

const styles = `
.bx-section{padding:72px 0}
.bx-wrap{display:grid;grid-template-columns:1fr 1.25fr;gap:40px;align-items:start}
.bx-intro h2{margin:8px 0 12px}
.bx-models{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 0;padding:0;list-style:none}
.bx-models li{padding:6px 12px;border-radius:999px;border:1px solid var(--site-accent,#B38B55);font-size:.85rem;font-weight:600}
.bx-card{background:var(--site-surface,#FFFEFC);border:1px solid rgba(23,26,36,.1);border-radius:20px;padding:24px}
.bx-card h3{margin:0 0 4px}
.bx-sub{margin:0 0 16px;color:#777;font-size:.9rem}
.bx-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:18px;row-gap:18px;align-items:start;margin-top:18px}
.bx-grid label{display:flex;flex-direction:column;align-items:stretch;gap:7px;font-size:.88rem;font-weight:600;line-height:1.4;min-width:0;margin:0}
.bx-grid input,.bx-grid select,.bx-grid textarea{display:block;width:100%;box-sizing:border-box;font:inherit;font-weight:400;line-height:1.4;padding:12px 13px;border:1px solid #d9d6cf;border-radius:10px;background:#fff;min-width:0;margin:0;min-height:44px}
.bx-grid textarea{min-height:96px;resize:vertical}
.bx-grid input:focus,.bx-grid select:focus,.bx-grid textarea:focus{outline:2px solid rgba(179,139,85,.25);border-color:var(--site-accent,#B38B55)}
.bx-card form{display:flex;flex-direction:column;gap:0}
.bx-card form>h3{margin:0 0 6px;font-size:1.35rem;line-height:1.3}
.bx-card form>.bx-sub{margin:0 0 4px}
.bx-card .bx-span{grid-column:1/-1}
.bx-card .bx-grid>.bx-span{width:100%}
.bx-card .bx-grid>.bx-span> b{display:block;margin-bottom:8px}
.bx-card .bx-progress{margin:8px 0 12px}
.bx-span{grid-column:1/-1}
.bx-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.bx-steps{display:grid;gap:10px;margin:6px 0 0}
.bx-step{display:grid;grid-template-columns:72px 1fr auto;gap:12px;align-items:center;padding:10px;border:1px solid #e3dfd7;border-radius:14px;background:#fff}
.bx-step.active{border-color:var(--site-accent,#B38B55);box-shadow:0 0 0 3px rgba(179,139,85,.18)}
.bx-step.locked{opacity:.55}
.bx-thumb{width:72px;height:72px;border-radius:10px;background:#f1eee8;display:grid;place-items:center;overflow:hidden;color:#999}
.bx-thumb img{width:100%;height:100%;object-fit:cover}
.bx-step b{display:block;font-size:.95rem}
.bx-step small{display:block;color:#777;line-height:1.35;margin-top:2px}
.bx-btn{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:10px;padding:9px 14px;font:inherit;font-weight:700;font-size:.85rem;cursor:pointer;background:var(--site-accent,#B38B55);color:#fff;white-space:nowrap}
.bx-btn.ghost{background:transparent;color:inherit;border:1px solid #cfcac0}
.bx-btn:disabled{opacity:.5;cursor:not-allowed}
.bx-progress{height:6px;background:#ece8e0;border-radius:99px;overflow:hidden;margin:4px 0 10px}
.bx-progress span{display:block;height:100%;background:var(--site-accent,#B38B55);transition:width .3s}
.bx-msg{padding:12px 14px;border-radius:12px;background:#f6efe3;margin-top:14px;font-size:.9rem}
.bx-msg.err{background:#fde8e6;color:#8a1f17}
.bx-note{font-size:.8rem;color:#777;margin:10px 0 0}
.bx-submit{width:100%;justify-content:center;padding:13px;font-size:.95rem;margin-top:18px}
.bx-success{text-align:center;padding:30px 10px}
.bx-success svg{color:var(--site-accent,#B38B55)}
@media(max-width:860px){.bx-wrap{grid-template-columns:1fr;gap:24px}.bx-grid{grid-template-columns:1fr;row-gap:16px}.bx-step{grid-template-columns:60px 1fr}.bx-step .bx-btn{grid-column:1/-1;justify-content:center}.bx-thumb{width:60px;height:60px}}

.bx-section{display:block!important;opacity:1!important;visibility:visible!important;transform:none!important;color:#20232D!important;padding:72px 20px!important;max-width:1180px;margin:0 auto;position:relative;z-index:1}
.bx-section *{opacity:1!important;visibility:visible!important;transform:none!important}
.bx-section h2{color:#20232D!important;font-size:2rem;line-height:1.2}
.bx-section p,.bx-section label,.bx-section b,.bx-section small,.bx-section li,.bx-section h3{color:#20232D!important}
.bx-sub,.bx-step small,.bx-note{color:#6b6b6b!important}
.bx-card{background:#FFFEFC!important;display:block!important}
.bx-wrap{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:28px!important;align-items:start!important}
.bx-intro{width:100%;max-width:900px;margin:0 auto;text-align:center}
.bx-intro h2,.bx-intro p{text-align:center}
.bx-intro .bx-models{justify-content:center}
.bx-card{width:100%;max-width:900px;box-sizing:border-box;margin:0 auto}
.bx-btn{color:#fff!important}
.bx-btn.ghost{color:#20232D!important}
.bx-msg.err{color:#8a1f17!important}
`

/* ------------------------------------------------------------------ */
/* PUBLIC SECTION                                                      */
/* ------------------------------------------------------------------ */
export function ExchangeSection({ settings }) {
  const empty = { type: 'exchange', name: '', phone: '', email: '', brand: '', model: '', customModel: '', battery: '', customBattery: '', colour: '', customColour: '', year: '', km: '', price: '', wanted: '', notes: '' }
  const [form, setForm] = useState(empty)
  const [photos, setPhotos] = useState({}) // key -> {blob, url}
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const inputRefs = useRef({})

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const modelOptions = form.brand ? Object.keys(EXCHANGE_CATALOG[form.brand] || {}) : []
  const selectedModel = EXCHANGE_CATALOG[form.brand]?.[form.model] || null
  const batteryOptions = [...new Set([...(selectedModel?.batteries || []), 'Not sure', OTHER])]
  const colourOptions = [...new Set([...(selectedModel?.colours || []), OTHER])]
  const modelForSave = form.model === OTHER ? form.customModel.trim() : form.model
  const batteryForSave = form.battery === OTHER ? (form.customBattery.trim() ? ` (${form.customBattery.trim()})` : '') : form.battery === 'Not sure' ? ' (Battery capacity not sure)' : form.battery ? ` (${form.battery})` : ''
  const colourForSave = form.colour === OTHER ? form.customColour.trim() : form.colour
  const doneCount = PHOTO_STEPS.filter(s => photos[s.key]).length
  const activeIndex = PHOTO_STEPS.findIndex(s => !photos[s.key]) // -1 when all done

  useEffect(() => () => Object.values(photos).forEach(p => URL.revokeObjectURL(p.url)), []) // cleanup on unmount

  async function onPick(step, file) {
    if (!file) return
    if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) && !file.type.startsWith('image/')) {
      setError('Please choose an image file.')
      return
    }
    setError('')
    const blob = await compressImage(file)
    setPhotos(p => {
      if (p[step.key]) URL.revokeObjectURL(p[step.key].url)
      return { ...p, [step.key]: { blob, url: URL.createObjectURL(blob) } }
    })
  }

  async function submit(e) {
    e.preventDefault()
    if (e.currentTarget.elements.website?.value) return // honeypot
    setError('')
    setMsg('')
    if (!EXCHANGE_BRANDS.includes(form.brand)) return setError('Please select one of the supported EV brands.')
    if (!modelForSave) return setError('Please select or enter your vehicle model.')
    if (!form.battery) return setError('Please select the battery pack, or choose Not sure.')
    if (!colourForSave) return setError('Please select or enter the vehicle colour.')
    if (doneCount < PHOTO_STEPS.length) return setError('Please add all photos in sequence before submitting.')

    setBusy(true)
    try {
      const db = requireSupabase()
      const folder = crypto.randomUUID()
      const photo_paths = {}
      for (const step of PHOTO_STEPS) {
        const path = `${folder}/${step.key}.jpg`
        const { error: upErr } = await db.storage
          .from(BUCKET)
          .upload(path, photos[step.key].blob, { contentType: 'image/jpeg', upsert: false })
        if (upErr) throw upErr
        photo_paths[step.key] = path
      }
      const { error: insErr } = await db.from('exchange_requests').insert({
        request_type: form.type,
        vehicle_brand: form.brand,
        customer_name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        vehicle_model: `${modelForSave}${batteryForSave}`.slice(0, 100),
        manufacture_year: form.year ? Number(form.year) : null,
        odometer_km: form.km ? Number(form.km) : null,
        colour: colourForSave.trim() || null,
        expected_price: form.price ? Number(form.price) : null,
        wanted_vehicle: form.type === 'exchange' ? (form.wanted.trim() || null) : null,
        notes: form.notes.trim() || null,
        photo_paths,
      })
      if (insErr) throw insErr
      Object.values(photos).forEach(p => URL.revokeObjectURL(p.url))
      setPhotos({})
      setForm(empty)
      setDone(true)
    } catch (err) {
      setError(err.message || 'Could not send your exchange request. Please try again or call us.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="bx-section" id="exchange">
      <style>{styles}</style>
      <div className="bx-wrap">
        <div className="bx-intro">
          <span className="eyebrow">Sell / Exchange your EV</span>
          <h2>Get value for your electric vehicle.</h2>
          <p>
            Sell your current electric two-wheeler or exchange it for another EV.
            Share the details and photos; our team will contact you with an indicative offer.
            Final value is confirmed after a physical inspection.
          </p>
          <p className="bx-sub" style={{ marginTop: 18 }}>We currently accept these brands:</p>
          <ul className="bx-models">
            {EXCHANGE_BRANDS.map(brand => <li key={brand}>{brand}</li>)}
          </ul>
        </div>

        <div className="bx-card">
          {done ? (
            <div className="bx-success">
              <CheckCircle2 size={44} />
              <h3>Request received</h3>
              <p>Thank you! Our team will review your photos and contact you shortly.</p>
              <button type="button" className="bx-btn ghost" onClick={() => setDone(false)}>Submit another</button>
            </div>
          ) : (
            <form onSubmit={submit}>
              <h3>{form.type === 'exchange' ? 'Exchange your EV' : 'Sell your EV'}</h3>
              <p className="bx-sub">Fields marked * are required.</p>
              {!isConfigured && <div className="bx-msg">Preview mode: connect Supabase to enable submissions.</div>}

              <div className="bx-grid">
                <input name="website" className="bx-hp" tabIndex="-1" autoComplete="off" aria-hidden="true" />
                <label className="bx-span">Request type *
                  <select required value={form.type} onChange={e => set('type', e.target.value)}>
                    <option value="exchange">Exchange my EV</option>
                    <option value="sell">Sell my EV</option>
                  </select>
                </label>
                <label>Your name *<input required maxLength="100" value={form.name} onChange={e => set('name', e.target.value)} /></label>
                <label>Mobile number *<input required type="tel" pattern="[0-9 +()-]{10,16}" maxLength="16" value={form.phone} onChange={e => set('phone', e.target.value)} /></label>
                <label>Email (optional)<input type="email" maxLength="254" value={form.email} onChange={e => set('email', e.target.value)} /></label>
                <label>EV brand *
                  <select required value={form.brand} onChange={e => setForm(f => ({ ...f, brand: e.target.value, model: '', customModel: '', battery: '', customBattery: '', colour: '', customColour: '' }))}>
                    <option value="">Select brand</option>
                    {EXCHANGE_BRANDS.map(brand => <option key={brand} value={brand}>{brand}</option>)}
                  </select>
                </label>
                <label>Vehicle model *
                  <select required value={form.model} disabled={!form.brand} onChange={e => setForm(f => ({ ...f, model: e.target.value, customModel: '', battery: '', customBattery: '', colour: '', customColour: '' }))}>
                    <option value="">{form.brand ? 'Select model' : 'Select brand first'}</option>
                    {modelOptions.map(model => <option key={model} value={model}>{model}</option>)}
                    <option value={OTHER}>Other / not listed</option>
                  </select>
                </label>
                {form.model === OTHER && <label>Enter your model *<input required maxLength="75" placeholder="Enter model name" value={form.customModel} onChange={e => set('customModel', e.target.value)} /></label>}
                <label>Battery pack *
                  <select required value={form.battery} disabled={!form.model} onChange={e => set('battery', e.target.value)}>
                    <option value="">{form.model ? 'Select battery capacity' : 'Select model first'}</option>
                    {batteryOptions.map(option => <option key={option} value={option}>{option}</option>)}
                  </select>
                </label>
                {form.battery === OTHER && <label>Enter battery capacity *<input required maxLength="30" placeholder="e.g. 3.2 kWh" value={form.customBattery} onChange={e => set('customBattery', e.target.value)} /></label>}
                <label>Vehicle colour *
                  <select required value={form.colour} disabled={!form.model} onChange={e => setForm(f => ({ ...f, colour: e.target.value, customColour: '' }))}>
                    <option value="">{form.model ? 'Select colour' : 'Select model first'}</option>
                    {colourOptions.map(option => <option key={option} value={option}>{option}</option>)}
                  </select>
                </label>
                {form.colour === OTHER && <label>Enter vehicle colour *<input required maxLength="60" placeholder="Enter colour name" value={form.customColour} onChange={e => set('customColour', e.target.value)} /></label>}
                <label>Year of purchase<input type="number" min="2018" max={new Date().getFullYear()} value={form.year} onChange={e => set('year', e.target.value)} /></label>
                <label>Kilometres driven<input type="number" min="0" max="500000" value={form.km} onChange={e => set('km', e.target.value)} /></label>
                <label>Expected price (₹)<input type="number" min="0" max="10000000" value={form.price} onChange={e => set('price', e.target.value)} /></label>
                {form.type === 'exchange' && <label className="bx-span">Which vehicle would you like in exchange? (optional)
                  <input maxLength="120" placeholder="Enter preferred vehicle" value={form.wanted} onChange={e => set('wanted', e.target.value)} />
                </label>}
                <label className="bx-span">Condition / known issues
                  <textarea rows="3" maxLength="2000" placeholder="Scratches, battery condition, service history, charger included…" value={form.notes} onChange={e => set('notes', e.target.value)} />
                </label>

                <div className="bx-span">
                  <b style={{ fontSize: '.95rem' }}>Vehicle photos — {doneCount} of {PHOTO_STEPS.length}</b>
                  <div className="bx-progress"><span style={{ width: `${(doneCount / PHOTO_STEPS.length) * 100}%` }} /></div>
                  <div className="bx-steps">
                    {PHOTO_STEPS.map((step, i) => {
                      const photo = photos[step.key]
                      const locked = !photo && activeIndex !== i
                      const active = activeIndex === i
                      return (
                        <div key={step.key} className={`bx-step ${active ? 'active' : ''} ${locked ? 'locked' : ''}`}>
                          <div className="bx-thumb">
                            {photo ? <img src={photo.url} alt={step.title} /> : locked ? <Lock size={20} /> : <Camera size={22} />}
                          </div>
                          <div>
                            <b>{i + 1}. {step.title}</b>
                            <small>{step.hint}</small>
                          </div>
                          <div>
                            <input
                              ref={el => (inputRefs.current[step.key] = el)}
                              type="file"
                              accept="image/*"
                              capture="environment"
                              hidden
                              onChange={e => { onPick(step, e.target.files?.[0]); e.target.value = '' }}
                            />
                            {photo ? (
                              <button type="button" className="bx-btn ghost" onClick={() => inputRefs.current[step.key]?.click()}>
                                <RefreshCw size={14} /> Retake
                              </button>
                            ) : (
                              <button type="button" className="bx-btn" disabled={locked} onClick={() => inputRefs.current[step.key]?.click()}>
                                <Camera size={14} /> {locked ? 'Locked' : 'Take photo'}
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <p className="bx-note">On a phone this opens the camera. On a computer you can choose a file. Photos are resized automatically.</p>
                </div>
              </div>

              {error && <div className="bx-msg err" role="alert">{error}</div>}
              {msg && <div className="bx-msg">{msg}</div>}

              <button className="bx-btn bx-submit" disabled={busy || !isConfigured || doneCount < PHOTO_STEPS.length}>
                {busy ? 'Uploading photos…' : `Send ${form.type} request`} <ArrowRight size={16} />
              </button>
              <p className="bx-note">Please don’t upload documents with personal ID numbers. Offer is indicative until physical inspection.</p>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* OWNER DASHBOARD VIEW                                                */
/* ------------------------------------------------------------------ */
export function ExchangeAdmin() {
  const [rows, setRows] = useState([])
  const [urls, setUrls] = useState({}) // path -> signed url
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(null)

  async function load() {
    setLoading(true)
    try {
      const db = requireSupabase()
      const { data, error: err } = await db.from('exchange_requests').select('*').order('created_at', { ascending: false })
      if (err) throw err
      setRows(data || [])
      const paths = (data || []).flatMap(r => Object.values(r.photo_paths || {}))
      if (paths.length) {
        const { data: signed } = await db.storage.from(BUCKET).createSignedUrls(paths, 3600)
        const map = {}
        ;(signed || []).forEach(s => { if (s.signedUrl) map[s.path] = s.signedUrl })
        setUrls(map)
      }
    } catch (e) {
      setError(e.message || 'Could not load exchange requests.')
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])

  async function setStatus(row, status) {
    const { error: err } = await requireSupabase().from('exchange_requests').update({ status }).eq('id', row.id)
    if (err) return setError(err.message)
    setRows(rs => rs.map(r => (r.id === row.id ? { ...r, status } : r)))
  }

  const wa = r => {
    const d = String(r.phone || '').replace(/\D/g, '')
    const n = d.length === 10 ? '91' + d : d
    return `https://wa.me/${n}?text=${encodeURIComponent(`Hello ${r.customer_name}, thank you for your ${r.request_type || 'exchange'} request for ${r.vehicle_brand ? `${r.vehicle_brand} ` : ''}${r.vehicle_model} at Bhabireev E-Mobility.`)}`
  }

  return (
    <>
      <style>{styles + `.bx-admin-card{background:#fff;border:1px solid #e3dfd7;border-radius:16px;padding:16px;margin-bottom:14px}.bx-admin-head{display:flex;justify-content:space-between;gap:12px;flbx-wrap:wrap}.bx-admin-photos{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px;margin-top:12px}.bx-admin-photos figure{margin:0}.bx-admin-photos img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;cursor:zoom-in;background:#f1eee8}.bx-admin-photos figcaption{font-size:.75rem;color:#777;text-align:center;margin-top:3px}.bx-lightbox{position:fixed;inset:0;background:rgba(0,0,0,.85);display:grid;place-items:center;z-index:999;cursor:zoom-out}.bx-lightbox img{max-width:94vw;max-height:92vh;border-radius:8px}`}</style>
      <div className="page-title-row">
        <div>
          <span className="eyebrow">EXCHANGE / SELL</span>
          <h1>Sell & exchange requests</h1>
          <p>Customer sell and exchange requests with their vehicle photos.</p>
        </div>
        <span className="count-chip">{rows.length} total</span>
      </div>
      {error && <div className="inline-alert">{error}</div>}
      {loading ? <div className="loading-panel">Loading requests…</div> : !rows.length ? <div className="empty-small">No exchange requests yet.</div> : rows.map(r => (
        <div className="bx-admin-card" key={r.id}>
          <div className="bx-admin-head">
            <div>
              <b>{r.customer_name}</b> · {r.vehicle_brand ? `${r.vehicle_brand} ` : ''}{r.vehicle_model}
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', margin: '5px 0' }}>
                <span style={{ display: 'inline-block', padding: '3px 9px', borderRadius: 99, background: r.request_type === 'sell' ? '#eee8df' : '#e9edf2', color: '#252B3A', fontSize: '.72rem', fontWeight: 800, textTransform: 'uppercase' }}>{r.request_type || 'exchange'}</span>
              </div>
              <div style={{ color: '#777', fontSize: '.85rem' }}>
                {[r.manufacture_year, r.odometer_km != null && `${Number(r.odometer_km).toLocaleString('en-IN')} km`, r.colour, r.expected_price && `Expects ₹${Number(r.expected_price).toLocaleString('en-IN')}`].filter(Boolean).join(' · ')}
              </div>
              <div style={{ fontSize: '.85rem', marginTop: 4 }}>
                <a href={`tel:${r.phone}`}>{r.phone}</a> · <a href={wa(r)} target="_blank" rel="noopener noreferrer">WhatsApp</a>{r.email ? ` · ${r.email}` : ''}
              </div>
              {r.request_type !== 'sell' && r.wanted_vehicle && <div style={{ fontSize: '.85rem' }}>Wants: {r.wanted_vehicle}</div>}
              {r.notes && <div style={{ fontSize: '.85rem', marginTop: 4 }}>{r.notes}</div>}
            </div>
            <div style={{ textAlign: 'right' }}>
              <select className="status-select" value={r.status} onChange={e => setStatus(r, e.target.value)}>
                {['new', 'contacted', 'inspection scheduled', 'offer made', 'completed', 'rejected'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <div style={{ color: '#777', fontSize: '.8rem', marginTop: 4 }}>{new Date(r.created_at).toLocaleDateString('en-IN')}</div>
            </div>
          </div>
          <div className="bx-admin-photos">
            {PHOTO_STEPS.map(s => {
              const u = urls[r.photo_paths?.[s.key]]
              return (
                <figure key={s.key}>
                  {u ? <img src={u} alt={s.title} onClick={() => setPreview(u)} /> : <div style={{ aspectRatio: 1, background: '#f1eee8', borderRadius: 10 }} />}
                  <figcaption>{s.title}</figcaption>
                </figure>
              )
            })}
          </div>
        </div>
      ))}
      {preview && <div className="bx-lightbox" onClick={() => setPreview(null)}><img src={preview} alt="Exchange vehicle" /></div>}
    </>
  )
}
