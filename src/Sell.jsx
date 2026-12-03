import React, { useEffect, useState } from 'react'
import { isConfigured, supabase } from './lib/supabase'
import { whatsappUrl } from './Features'

const BUCKET = 'sell-photos'
export const PHOTO_SLOTS = [['front', 'Front side'], ['back', 'Back side'], ['left', 'Left side'], ['right', 'Right side'], ['front-tyre', 'Front tyre'], ['rear-tyre', 'Rear tyre'], ['meter', 'Meter / km reading'], ['battery-charger', 'Battery and charger']]

// Phone photos are large, so shrink them to a JPEG before uploading.
async function shrink(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, 1600 / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
    return await new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Could not read this photo.')), 'image/jpeg', 0.82))
  } catch {
    throw new Error(`Could not read ${file.name}. Please use a JPG or PNG photo.`)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function SellForm({ settings }) {
  const [photos, setPhotos] = useState({}), [busy, setBusy] = useState(false), [error, setError] = useState(''), [done, setDone] = useState(null)

  async function submit(e) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget))
    if (f.website) return
    setError('')
    if (!isConfigured) { setError('Online requests are not connected yet. Please WhatsApp us.'); return }
    setBusy(true)
    try {
      const chosen = PHOTO_SLOTS.filter(([key]) => photos[key])
      const ready = await Promise.all(chosen.map(async ([key]) => [key, await shrink(photos[key])]))
      const id = crypto.randomUUID()
      const { error: saveError } = await supabase.from('sell_requests').insert({
        id, request_type: f.type, customer_name: f.name.trim(), phone: f.phone.trim(), vehicle_model: f.model.trim(),
        year: f.year ? Number(f.year) : null, km: f.km ? Number(f.km) : null, expected_price: f.price ? Number(f.price) : null,
        wanted_vehicle: f.wanted?.trim() || null, notes: f.notes.trim() || null,
      })
      if (saveError) throw saveError
      let failed = 0
      for (const [key, blob] of ready) {
        const { error: uploadError } = await supabase.storage.from(BUCKET).upload(`${id}/${key}.jpg`, blob, { contentType: 'image/jpeg' })
        if (uploadError) failed += 1
      }
      const ref = id.slice(0, 8).toUpperCase()
      setDone({ ref, failed, message: [`${f.type === 'exchange' ? 'Exchange' : 'Sell'} request ${ref}`, `Name: ${f.name}`, `Mobile: ${f.phone}`, `Vehicle: ${f.model}`, `Year: ${f.year || '-'}`, `Km run: ${f.km || '-'}`, `Expected price: ${f.price || '-'}`, ...(f.type === 'exchange' ? [`Wants: ${f.wanted || '-'}`] : []), `Photos saved on website: ${ready.length - failed}`].join('\n') })
      setPhotos({})
    } catch (err) {
      setError(err.message || 'Could not send. Please try again or WhatsApp us.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="section container" id="sell"><div className="info-card tool-form">
    <h3>Sell or exchange your scooter</h3>
    {done ? <>
      <p><b>Saved. Your reference number is {done.ref}.</b></p>
      {done.failed > 0 && <p role="alert">{done.failed} photo(s) did not upload. Please attach them in WhatsApp.</p>}
      <a className="button button-green full" target="_blank" rel="noopener noreferrer" href={whatsappUrl(settings, done.message)}>Now send on WhatsApp</a>
      <button type="button" className="button button-light" onClick={() => setDone(null)}>Send another request</button>
    </> : <SellFields busy={busy} error={error} photos={photos} setPhotos={setPhotos} onSubmit={submit} />}
  </div></section>
}

function SellFields({ busy, error, photos, setPhotos, onSubmit }) {
  const [type, setType] = useState('sell')
  const field = (name, label, props = {}) => <label>{label}<input name={name} maxLength="100" {...props} /></label>
  return <form className="tool-form" onSubmit={onSubmit}>
    <input name="website" className="hp-field" tabIndex="-1" autoComplete="off" aria-hidden="true" />
    <label>I want to<select name="type" value={type} onChange={e => setType(e.target.value)}><option value="sell">Sell my scooter</option><option value="exchange">Exchange my scooter</option></select></label>
    <div className="sell-grid">
      {field('name', 'Your name *', { required: true })}
      {field('phone', 'Mobile number *', { required: true, type: 'tel', minLength: 10, maxLength: 16 })}
      {field('model', 'Brand and model *', { required: true })}
      {field('year', 'Year', { type: 'number', min: 2000, max: 2100 })}
      {field('km', 'Kilometres run', { type: 'number', min: 0, max: 2000000 })}
      {field('price', 'Expected price (₹)', { type: 'number', min: 0, max: 10000000 })}
      {type === 'exchange' && field('wanted', 'Which vehicle do you want?')}
      {field('notes', 'Any problem or note', { maxLength: 1000 })}
    </div>
    <b>Photos (add as many as you can)</b>
    <div className="sell-grid">{PHOTO_SLOTS.map(([key, label]) => <label key={key} className="photo-slot">{label}
      <input type="file" accept="image/*" onChange={e => { const file = e.target.files[0]; setPhotos(p => ({ ...p, [key]: file })) }} />
      {photos[key] && <Preview file={photos[key]} label={label} />}
    </label>)}</div>
    <label className="consent"><input type="checkbox" required /> I agree that these details and photos may be stored to answer my request.</label>
    {error && <div className="inline-alert" role="alert">{error}</div>}
    <button className="button button-green full" disabled={busy}>{busy ? 'Uploading, please wait…' : 'Submit request'}</button>
  </form>
}

function Preview({ file, label }) {
  const [url, setUrl] = useState('')
  useEffect(() => { const next = URL.createObjectURL(file); setUrl(next); return () => URL.revokeObjectURL(next) }, [file])
  return <img src={url} alt={`${label} preview`} />
}

export function SellRequests() {
  const [rows, setRows] = useState([]), [photos, setPhotos] = useState({}), [message, setMessage] = useState('')
  async function load() {
    const { data, error } = await supabase.from('sell_requests').select('*').order('created_at', { ascending: false })
    if (error) setMessage(`Could not load requests. Run add-sell.sql in Supabase. (${error.message})`)
    else setRows(data || [])
  }
  useEffect(() => { load() }, [])
  async function filesFor(id) {
    const { data, error } = await supabase.storage.from(BUCKET).list(id)
    if (error) throw error
    return (data || []).map(x => `${id}/${x.name}`)
  }
  async function showPhotos(id) {
    try {
      const paths = await filesFor(id)
      if (!paths.length) { setPhotos(p => ({ ...p, [id]: [] })); return }
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600)
      if (error) throw error
      setPhotos(p => ({ ...p, [id]: data.map((x, i) => ({ url: x.signedUrl, name: PHOTO_SLOTS.find(([k]) => paths[i].endsWith(`/${k}.jpg`))?.[1] || 'Photo' })) }))
    } catch (err) { setMessage(err.message) }
  }
  async function setStatus(id, status) {
    const { error } = await supabase.from('sell_requests').update({ status }).eq('id', id)
    if (error) setMessage(error.message); else load()
  }
  async function remove(row) {
    if (!window.confirm(`Delete the request and photos from ${row.customer_name}?`)) return
    try {
      const paths = await filesFor(row.id)
      if (paths.length) { const { error } = await supabase.storage.from(BUCKET).remove(paths); if (error) throw error }
      const { error } = await supabase.from('sell_requests').delete().eq('id', row.id)
      if (error) throw error
      load()
    } catch (err) { setMessage(err.message) }
  }
  return <>
    <div className="page-title-row"><div><span className="eyebrow">FROM YOUR WEBSITE</span><h1>Sell / exchange requests</h1><p>Details and photos sent by customers.</p></div><button type="button" className="button button-light" onClick={load}>Refresh</button></div>
    {message && <div className="inline-alert" role="alert">{message}</div>}
    {!rows.length && !message && <div className="empty-small">No requests yet.</div>}
    {rows.map(r => <section className="admin-panel sell-request" key={r.id}>
      <h2>{r.request_type === 'exchange' ? 'Exchange' : 'Sell'}: {r.vehicle_model}</h2>
      <p>Ref {r.id.slice(0, 8).toUpperCase()} · {new Date(r.created_at).toLocaleDateString('en-IN')}</p>
      <p><b>{r.customer_name}</b> · {r.phone}</p>
      <p>Year: {r.year ?? '—'} · Km: {r.km ?? '—'} · Expected: {r.expected_price != null ? `₹${Number(r.expected_price).toLocaleString('en-IN')}` : '—'}</p>
      {r.wanted_vehicle && <p>Wants: {r.wanted_vehicle}</p>}{r.notes && <p>Note: {r.notes}</p>}
      <div className="hero-actions">
        <button type="button" className="button button-green" onClick={() => showPhotos(r.id)}>View photos</button>
        <a className="button button-light" href={`tel:${r.phone.replace(/[^\d+]/g, '')}`}>Call</a>
        <a className="button button-light" target="_blank" rel="noopener noreferrer" href={whatsappUrl({ whatsapp_number: r.phone }, `Hello ${r.customer_name}, we received your request for ${r.vehicle_model}.`)}>WhatsApp</a>
        <select className="status-select" aria-label="Status" value={r.status} onChange={e => setStatus(r.id, e.target.value)}>{['new', 'contacted', 'inspected', 'bought', 'closed'].map(x => <option key={x}>{x}</option>)}</select>
        <button type="button" className="button button-light" onClick={() => remove(r)}>Delete</button>
      </div>
      {photos[r.id] && (photos[r.id].length ? <div className="sell-grid">{photos[r.id].map(p => <a key={p.url} href={p.url} target="_blank" rel="noreferrer" className="photo-slot">{p.name}<img src={p.url} alt={p.name} /></a>)}</div> : <p>No photos were uploaded.</p>)}
    </section>)}
  </>
}
