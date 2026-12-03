import React, { useEffect, useState } from 'react'
import { requireSupabase } from './lib/supabase'
import { DEFAULT_GUARANTEE, whatsappUrl } from './Features'

const rupees = n => `₹${Number(n || 0).toLocaleString('en-IN')}`
const showDate = d => d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-IN') : '—'
export const today = () => new Date().toLocaleDateString('en-CA')

function addToDate(date, { days = 0, years = 0 }) {
  if (!date) return ''
  const [y, m, d] = date.split('-').map(Number)
  const result = new Date(Date.UTC(y + years, m - 1, d + days))
  // 29 February plus whole years ends on 28 February
  if (years && result.getUTCMonth() !== m - 1) result.setUTCDate(0)
  return result.toISOString().slice(0, 10)
}
const warrantyEnd = r => r.warranty_years > 0 ? addToDate(r.sale_date, { years: Number(r.warranty_years) }) : ''
const totalCost = r => Number(r.purchase_price || 0) + Number(r.repair_cost || 0)
const profit = r => Number(r.selling_price || 0) - totalCost(r)

/* ---------- Website: service request and referral offer ---------- */
export function AfterSale({ settings }) {
  function submit(e) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    window.open(whatsappUrl(settings, `Service request\nName: ${f.get('name')}\nVehicle: ${f.get('vehicle')}\nProblem: ${f.get('problem')}`), '_blank', 'noopener,noreferrer')
  }
  return <section className="section container" id="service"><div className="info-grid">
    <form className="info-card tool-form" onSubmit={submit}><h3>Service request</h3><p>Bought from us and need help? Send the details on WhatsApp.</p>
      <label>Your name<input name="name" required maxLength="100" /></label>
      <label>Vehicle<input name="vehicle" required maxLength="100" /></label>
      <label>What is the problem?<input name="problem" required maxLength="300" /></label>
      <button className="button button-green full">Continue on WhatsApp</button></form>
    {settings?.referral_text && <article className="info-card"><h3>Refer a friend</h3><p>{settings.referral_text}</p>
      <a className="button button-light" target="_blank" rel="noopener noreferrer" href={whatsappUrl(settings, 'Hello, I would like to refer a friend.\nMy name: \nFriend\'s name: ')}>Refer on WhatsApp</a></article>}
  </div></section>
}

export function ReferralSetting({ settings, onSave }) {
  const [text, setText] = useState('')
  useEffect(() => setText(settings.referral_text || ''), [settings])
  return <section className="admin-panel settings-panel"><h2>Referral offer</h2>
    <form className="form-grid" onSubmit={e => { e.preventDefault(); onSave({ referral_text: text.trim() }) }}>
      <label className="span-2">Offer shown on the website (leave blank to hide)<textarea rows="3" maxLength="500" value={text} onChange={e => setText(e.target.value)} /></label>
      <div className="span-2 form-end"><button className="button button-green">Save offer</button></div>
    </form></section>
}

/* ---------- Owner: sales, customers, profit and receipts ---------- */
const EMPTY = { vehicle_id: '', vehicle_label: '', registration_no: '', purchase_price: '', repair_cost: '', selling_price: '', sale_date: '', customer_name: '', customer_phone: '', customer_address: '', warranty_years: 0, notes: '' }

function RecordForm({ record, vehicles, onSave, onCancel }) {
  const [d, setD] = useState({ ...EMPTY, ...Object.fromEntries(Object.entries(record).filter(([, v]) => v !== null)) })
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setD(x => ({ ...x, [k]: v }))
  const input = (key, label, props = {}) => <label>{label}<input value={d[key]} onChange={e => set(key, e.target.value)} {...props} /></label>
  function pick(id) {
    const v = vehicles.find(x => x.id === id)
    setD(x => ({ ...x, vehicle_id: id, ...(v ? { vehicle_label: `${v.brand} ${v.model} (${v.year})`, selling_price: x.selling_price || v.price, warranty_years: v.warranty_type && v.warranty_type !== 'none' ? parseInt(v.warranty_details, 10) || 0 : 0 } : {}) }))
  }
  async function submit(e) { e.preventDefault(); setBusy(true); await onSave(d); setBusy(false) }
  const sold = Boolean(d.sale_date)
  return <section className="admin-panel"><h2>{record.id ? 'Edit record' : 'New record'}</h2><form className="form-grid" onSubmit={submit}>
    <label>Pick from inventory<select value={d.vehicle_id} onChange={e => pick(e.target.value)}><option value="">Not in the list</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.brand} {v.model} ({v.year})</option>)}</select></label>
    {input('vehicle_label', 'Vehicle *', { required: true, maxLength: 200 })}
    {input('registration_no', 'Registration / chassis number', { maxLength: 60 })}
    {input('purchase_price', 'Purchase price (₹)', { type: 'number', min: 0 })}
    {input('repair_cost', 'Repair cost (₹)', { type: 'number', min: 0 })}
    {input('selling_price', 'Selling price (₹)', { type: 'number', min: 0, required: sold })}
    {input('sale_date', 'Sale date (leave blank if unsold)', { type: 'date', max: today() })}
    {input('customer_name', 'Customer name', { required: sold, maxLength: 100 })}
    {input('customer_phone', 'Customer mobile', { required: sold, maxLength: 16 })}
    {input('customer_address', 'Customer address', { maxLength: 300 })}
    <label>Warranty remaining at sale<select value={d.warranty_years} onChange={e => set('warranty_years', Number(e.target.value))}><option value="0">No</option>{[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} year{n > 1 ? 's' : ''}</option>)}</select></label>
    {input('notes', 'Private notes', { maxLength: 1000 })}
    <div className="span-2 form-end"><button type="button" className="button button-light" onClick={onCancel}>Cancel</button><button className="button button-green" disabled={busy}>{busy ? 'Saving…' : 'Save record'}</button></div>
  </form></section>
}

function Receipt({ record: r, settings, onClose }) {
  const rows = [['Receipt number', String(r.id).slice(0, 8).toUpperCase()], ['Sale date', showDate(r.sale_date)], ['Customer', r.customer_name], ['Mobile', r.customer_phone], ['Address', r.customer_address || '—'],
    ['Vehicle', r.vehicle_label], ['Registration / chassis', r.registration_no || '—'], ['Amount', rupees(r.selling_price)],
    ['Warranty', r.warranty_years > 0 ? `Yes, ${r.warranty_years} year(s), until ${showDate(warrantyEnd(r))}` : 'No'],
    ['1-week guarantee until', showDate(addToDate(r.sale_date, { days: 7 }))]]
  return <div className="receipt-backdrop"><div className="receipt">
    <h2>{settings?.business_name || 'Bhabireev E-Mobility'}</h2><p>{settings?.location} · {settings?.contact_phone}</p><h3>Sale receipt</h3>
    <table><tbody>{rows.map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}</tbody></table>
    <p><b>1-week guarantee:</b> {r.guarantee_text || settings?.guarantee_text || DEFAULT_GUARANTEE}</p>
    <div className="signatures"><span>Seller signature</span><span>Customer signature</span></div>
    <div className="no-print form-end"><button type="button" className="button button-light" onClick={onClose}>Close</button><button type="button" className="button button-green" onClick={() => window.print()}>Print / save as PDF</button></div>
  </div></div>
}

export function Records({ vehicles, settings }) {
  const [records, setRecords] = useState([]), [editing, setEditing] = useState(null), [receipt, setReceipt] = useState(null), [message, setMessage] = useState(''), [search, setSearch] = useState('')
  async function load() {
    const { data, error } = await requireSupabase().from('sales_records').select('*').order('created_at', { ascending: false })
    if (error) setMessage(`Could not load records. Run add-records.sql in Supabase. (${error.message})`)
    else setRecords(data || [])
  }
  useEffect(() => { load() }, [])
  async function save(d) {
    const { id, created_at, ...rest } = d
    const row = { ...rest, vehicle_id: rest.vehicle_id || null, sale_date: rest.sale_date || null, purchase_price: Number(rest.purchase_price || 0), repair_cost: Number(rest.repair_cost || 0), selling_price: Number(rest.selling_price || 0), warranty_years: Number(rest.warranty_years || 0) }
    // keep the guarantee wording that applied on the day of sale
    row.guarantee_text = row.guarantee_text || (row.sale_date ? settings?.guarantee_text || DEFAULT_GUARANTEE : null)
    const table = requireSupabase().from('sales_records')
    const { error } = id ? await table.update(row).eq('id', id) : await table.insert(row)
    if (error) { setMessage(error.message); return }
    setEditing(null); setMessage('Record saved. If the vehicle is sold, also mark it Sold in Vehicle inventory.'); load()
  }
  async function remove(r) {
    if (!window.confirm(`Delete the record for ${r.vehicle_label}?`)) return
    const { error } = await requireSupabase().from('sales_records').delete().eq('id', r.id)
    if (error) setMessage(error.message); else load()
  }
  const sold = records.filter(r => r.sale_date)
  const shown = records.filter(r => `${r.vehicle_label} ${r.customer_name || ''} ${r.customer_phone || ''}`.toLowerCase().includes(search.toLowerCase()))
  return <>
    <div className="page-title-row"><div><span className="eyebrow">PRIVATE</span><h1>Sales and customers</h1><p>Costs, profit, buyers and warranty dates. Only you can see these.</p></div><button type="button" className="button button-green" onClick={() => setEditing({})}>＋ Add record</button></div>
    {message && <div className="inline-alert" role="status">{message}</div>}
    <div className="info-grid">
      <article className="info-card"><span>Vehicles sold (recorded here)</span><p className="tool-result">{sold.length}</p></article>
      <article className="info-card"><span>Sales amount</span><p className="tool-result">{rupees(sold.reduce((s, r) => s + Number(r.selling_price), 0))}</p></article>
      <article className="info-card"><span>Profit after purchase and repair</span><p className="tool-result">{rupees(sold.reduce((s, r) => s + profit(r), 0))}</p></article>
      <article className="info-card"><span>Money in unsold stock</span><p className="tool-result">{rupees(records.filter(r => !r.sale_date).reduce((s, r) => s + totalCost(r), 0))}</p></article>
    </div>
    {editing && <RecordForm key={editing.id || 'new'} record={editing} vehicles={vehicles} onSave={save} onCancel={() => setEditing(null)} />}
    <section className="admin-panel"><input className="record-search" placeholder="Search vehicle, customer or mobile" value={search} onChange={e => setSearch(e.target.value)} />
      <div className="table-scroll"><table className="data-table"><thead><tr><th>Vehicle</th><th>Customer</th><th>Cost</th><th>Sold for</th><th>Profit</th><th>Warranty ends</th><th>Actions</th></tr></thead><tbody>
        {shown.map(r => { const end = warrantyEnd(r); return <tr key={r.id}>
          <td><b>{r.vehicle_label}</b><small>{r.registration_no}</small></td>
          <td>{r.customer_name || '—'}<small>{r.customer_phone}</small></td>
          <td>{rupees(totalCost(r))}</td>
          <td>{r.sale_date ? <>{rupees(r.selling_price)}<small>{showDate(r.sale_date)}</small></> : 'In stock'}</td>
          <td>{r.sale_date ? rupees(profit(r)) : '—'}</td>
          <td>{end ? <>{showDate(end)}{end < today() && <small>Expired</small>}</> : '—'}</td>
          <td><div className="table-actions"><button type="button" onClick={() => setEditing(r)}>Edit</button>{r.sale_date && <button type="button" onClick={() => setReceipt(r)}>Receipt</button>}<button type="button" className="danger-action" onClick={() => remove(r)}>Delete</button></div></td>
        </tr> })}
      </tbody></table>{!shown.length && <div className="empty-small">No records yet.</div>}</div></section>
    {receipt && <Receipt record={receipt} settings={settings} onClose={() => setReceipt(null)} />}
    <style>{`
      .record-search{width:100%;padding:10px;margin-bottom:12px;border:1px solid #ddd;border-radius:8px}
      .receipt-backdrop{position:fixed;inset:0;z-index:99999;background:#000a;overflow:auto;padding:20px}
      .receipt{max-width:700px;margin:auto;background:#fff;color:#111;padding:32px;border-radius:8px}
      .receipt table{width:100%;border-collapse:collapse}.receipt th,.receipt td{border:1px solid #ccc;padding:7px 10px;text-align:left;font-size:14px}
      .signatures{display:flex;justify-content:space-between;margin:56px 0 24px}.signatures span{border-top:1px solid #111;padding-top:6px;min-width:180px}
      @media print{body *{visibility:hidden}.receipt,.receipt *{visibility:visible}.receipt-backdrop{position:absolute;background:none;padding:0;overflow:visible}.receipt{padding:0;max-width:none}.no-print{display:none!important}}
    `}</style>
  </>
}

export function FollowUpsDue({ enquiries, onOpen }) {
  const due = enquiries.filter(e => e.follow_up_date && e.follow_up_date <= today() && !['converted', 'closed'].includes(e.status))
  if (!due.length) return null
  return <div className="inline-alert"><b>{due.length} follow-up{due.length > 1 ? 's' : ''} due:</b> {due.map(e => `${e.customer_name} (${showDate(e.follow_up_date)})`).join(', ')} <button type="button" className="subtle-button" onClick={onOpen}>Open enquiries</button></div>
}
