import { useState, useMemo, useEffect } from 'react'
import { useApp, Sec, TRACKS, periodName, fmt, fdate, Tk } from '../lib'
import Icon from '../Icon'
import { Pipeline, Ring } from '../ui'
import { burst, stamp, CountUp } from '../motion'
import NomModal from './NomModal'
import Payroll from './Payroll'

// الشؤون الإدارية والمالية — الصرف: (1) الإحالة للصرف لكل المسارات، (2) تأكيد الإيداع وتسجيل «مكرَّم»، (3) كشف الإحالة
export default function Payout() {
  const { year, noms, divName, rpc, reload, say } = useApp()
  const [tab, setTab] = useState('refer'); const [sel, setSel] = useState(null); const [busy, setBusy] = useState(false)
  const [p2, setP2] = useState({}); const [p3, setP3] = useState({}); const [tf, setTf] = useState(''); const [qf, setQf] = useState(0)
  const [dd, setDd] = useState(new Date().toISOString().slice(0, 10))
  const [bud, setBud] = useState([])
  useEffect(() => { rpc('budget_table', { p_year: year }).then((r) => setBud(r || [])).catch(() => {}) }, [year, noms])
  const yr = useMemo(() => noms.filter((n) => n.year === year), [noms, year])
  const inQ = (n) => !qf || (n.track === 'innovator' ? n.period === Math.ceil(qf / 2) : n.period === qf)
  const ready = yr.filter((n) => n.status === 'approved' && (!tf || n.track === tf) && inQ(n))
  const sent = yr.filter((n) => n.status === 'to_pay' && (!tf || n.track === tf) && inQ(n))
  const appr = yr.filter((n) => n.status === 'approved'); const sentAll = yr.filter((n) => n.status === 'to_pay'); const done = yr.filter((n) => n.status === 'honored')
  const tot = (l) => l.reduce((s, n) => s + Number(n.amount || 0), 0)
  const c2 = ready.filter((n) => p2[n.id]); const c3 = sent.filter((n) => p3[n.id])
  const run = async (list, action, msg, setP, date, label, party) => {
    if (!list.length) return say('حدّد ترشيحاً واحداً على الأقل')
    if (!window.confirm(`${msg} لعدد ${list.length}؟`)) return
    setBusy(true); let ok = 0
    for (const n of list) { try { await rpc('transition_nomination', { p_id: n.id, p_action: action, p_date: date || null }); ok++ } catch (e) { say(e.message || 'تعذّر التنفيذ'); break } }
    setBusy(false); setP({}); await reload(); if (ok) { say(`تم تنفيذ ${ok} ترشيح`); stamp(label); if (party) burst() }
  }
  const all2 = ready.length > 0 && ready.every((n) => p2[n.id]); const all3 = sent.length > 0 && sent.every((n) => p3[n.id])
  const spend = useMemo(() => bud.map((r) => {
    const mine = yr.filter((n) => n.division_id === r.division_id)
    const paid = mine.filter((n) => ['to_pay', 'honored'].includes(n.status)).reduce((s, n) => s + Number(n.amount || 0), 0)
    const pend = mine.filter((n) => n.status === 'approved').reduce((s, n) => s + Number(n.amount || 0), 0)
    const total = Number(r.total || 0)
    return { id: r.division_id, name: r.division_name, total, paid, pend, left: Math.max(0, total - paid - pend) }
  }).filter((x) => x.total > 0).sort((a, b) => b.total - a.total), [bud, yr])
  const sp = spend.reduce((a, x) => ({ total: a.total + x.total, paid: a.paid + x.paid, pend: a.pend + x.pend, left: a.left + x.left }), { total: 0, paid: 0, pend: 0, left: 0 })
  const filters = <div className="flt" style={{ margin: '4px 0 10px' }}>
    <select value={tf} onChange={(e) => { setTf(e.target.value); setP2({}); setP3({}) }}><option value="">كل المسارات</option>{Object.entries(TRACKS).map(([k, T]) => <option key={k} value={k}>{T.short}</option>)}</select>
    <select value={qf} onChange={(e) => { setQf(+e.target.value); setP2({}); setP3({}) }}><option value={0}>السنة كاملة</option>{[1, 2, 3, 4].map((x) => <option key={x} value={x}>{periodName('service', x)}</option>)}</select></div>
  return <>
    <Pipeline active={tab === 'honor' ? 'to_pay' : tab === 'refer' ? 'approved' : ''} onPick={(k) => setTab(k === 'approved' ? 'refer' : 'honor')} stages={[
      { k: 'approved', l: 'معتمد بانتظار الإحالة', n: appr.length, sum: fmt(tot(appr)), icon: 'check', c: '#43b987' },
      { k: 'to_pay', l: 'أُحيل بانتظار الإيداع', n: sentAll.length, sum: fmt(tot(sentAll)), icon: 'coin', c: '#aa7f67' },
      { k: 'honored', l: 'مكرَّم (تم الإيداع)', n: done.length, sum: fmt(tot(done)), icon: 'trophy', c: '#00253e' }]} />
    <div className="tabs" style={{ marginTop: 14 }}>{[['refer', `الإحالة للصرف (${appr.length})`], ['honor', `تأكيد الإيداع وتسجيل مكرَّم (${sentAll.length})`], ['stmt', 'كشف الإحالة']].map(([k, l]) => <button key={k} className={`btn s ${k === tab ? '' : 'o'}`} onClick={() => setTab(k)}>{l}</button>)}</div>

    {tab === 'refer' && <div className="card apstep" style={{ '--c': '#aa7f67' }}>
      <div className="stephd"><span className="stn">1</span><div><h3>الإحالة للصرف</h3><div className="muted small">كل ما اعتُمد: المبادر (من اعتمادك)، وخدمة المستفيدين والمبتكر (من التطوير والدراسات).</div></div><span className="lc num">{ready.length}</span></div>
      {filters}
      <div className="tw">{ready.length ? <table><thead><tr><th><input type="checkbox" checked={all2} onChange={(e) => setP2(e.target.checked ? Object.fromEntries(ready.map((n) => [n.id, true])) : {})} /></th><th>الموظف</th><th>الجهة</th><th>المسار</th><th>الدورة</th><th>المبلغ</th><th /></tr></thead><tbody>
        {ready.map((n) => <tr key={n.id}><td><input type="checkbox" checked={!!p2[n.id]} onChange={(e) => setP2({ ...p2, [n.id]: e.target.checked })} /></td><td>{n.emp_name}</td><td className="small">{divName(n.division_id)}</td><td><Tk t={n.track} /></td><td className="small">{n.rank ? `المركز ${n.rank} · ` : ''}{periodName(n.track, n.period)}</td><td className="num"><b>{fmt(n.amount)}</b></td><td><button className="btn s o" onClick={() => setSel(n)}>فتح</button></td></tr>)}</tbody></table> : <div className="empty"><Icon n="check" size={24} />لا حوافز معتمدة بانتظار الإحالة.</div>}</div>
      <div className="stepft"><span className="muted small">المحدد: {c2.length} · <b className="num"><CountUp value={tot(c2)} /></b> ر.ع</span>
        <button className="btn o" onClick={() => setTab('stmt')}><Icon n="download" size={16} />كشف الإحالة (Excel / طباعة)</button>
        <button className="btn" disabled={busy || !c2.length} onClick={() => run(c2, 'to_pay', 'تصنيف الترشيحات المحددة «أُحيلت للصرف»', setP2, null, 'أُحيل للصرف')}><Icon n="coin" size={16} />إحالة المحدد للصرف</button></div>
    </div>}

    {tab === 'honor' && <div className="card apstep" style={{ '--c': '#00253e' }}>
      <div className="stephd"><span className="stn">2</span><div><h3>تأكيد الإيداع وتسجيل «مكرَّم»</h3><div className="muted small">بعد إيداع المبلغ في حساب الموظف، سجّل ذلك فتتحول حالته إلى «مكرَّم» ويظهر في المؤشرات وصفحة مدير جهته.</div></div><span className="lc num">{sent.length}</span></div>
      {filters}
      <div className="tw">{sent.length ? <table><thead><tr><th><input type="checkbox" checked={all3} onChange={(e) => setP3(e.target.checked ? Object.fromEntries(sent.map((n) => [n.id, true])) : {})} /></th><th>الموظف</th><th>الجهة</th><th>المسار</th><th>الدورة</th><th>المبلغ</th><th>أُحيل في</th></tr></thead><tbody>
        {sent.map((n) => <tr key={n.id}><td><input type="checkbox" checked={!!p3[n.id]} onChange={(e) => setP3({ ...p3, [n.id]: e.target.checked })} /></td><td>{n.emp_name}</td><td className="small">{divName(n.division_id)}</td><td><Tk t={n.track} /></td><td className="small">{n.rank ? `المركز ${n.rank} · ` : ''}{periodName(n.track, n.period)}</td><td className="num"><b>{fmt(n.amount)}</b></td><td className="small">{fdate(n.paid_on)}</td></tr>)}</tbody></table> : <div className="empty"><Icon n="check" size={24} />لا حوافز بانتظار تأكيد الإيداع.</div>}</div>
      <div className="stepft"><span className="muted small">المحدد: {c3.length} · <b className="num"><CountUp value={tot(c3)} /></b> ر.ع · مكرَّم حتى الآن: {done.length}</span>
        <label className="small" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>تاريخ الإيداع <input type="date" value={dd} onChange={(e) => setDd(e.target.value)} /></label>
        <button className="btn g" disabled={busy || !c3.length} onClick={() => run(c3, 'honor', 'تأكيد إيداع المبالغ وتسجيل المكرَّمين', setP3, dd, 'مكرَّم', true)}><Icon n="trophy" size={16} />تأكيد الإيداع — مكرَّم</button></div>
    </div>}

    {tab !== 'stmt' && spend.length > 0 && <div className="card dspend">
      <div className="dsh"><Ring size={84} value={sp.paid} max={sp.total || 1} color="#aa7f67">{Math.round((sp.paid / (sp.total || 1)) * 100)}%</Ring>
        <div><h3>الصرف لكل مديرية والمتبقي</h3><div className="muted small">من ميزانية كل مديرية (مبادر + خدمة المستفيدين + مبتكر): المصروف والمحال، والمعتمد قيد الإحالة، والمتبقي.</div>
          <div className="dsum"><span><b className="num"><CountUp value={sp.paid} /></b> ر.ع صُرف/أُحيل</span><span><b className="num">{fmt(sp.pend)}</b> معتمد قيد الإحالة</span><span><b className="num">{fmt(sp.left)}</b> متبقٍ</span></div></div></div>
      <div className="dlegend"><span><i className="dk" style={{ background: '#aa7f67' }} />صُرف / أُحيل</span><span><i className="dk" style={{ background: '#43b987' }} />معتمد قيد الإحالة</span><span><i className="dk" style={{ background: '#d5dde2' }} />متبقٍ</span></div>
      <div className="dsrows">{spend.map((x) => <div className="dsr" key={x.id}><span className="dsn" title={x.name}>{x.name}</span>
        <span className="dsb" title={`${x.name}: صُرف ${fmt(x.paid)} · معتمد ${fmt(x.pend)} · متبقٍ ${fmt(x.left)} من ${fmt(x.total)} ر.ع`}><i style={{ width: `${(x.paid / x.total) * 100}%`, background: '#aa7f67' }} /><i style={{ width: `${(x.pend / x.total) * 100}%`, background: '#43b987' }} /><i style={{ width: `${(x.left / x.total) * 100}%`, background: '#d5dde2' }} /></span>
        <span className="dsv num"><b>{fmt(x.paid)}</b> / {fmt(x.total)}<small>متبقٍ {fmt(x.left)}</small></span></div>)}</div></div>}
    {tab === 'stmt' && <Payroll />}
    {sel && <NomModal nom={sel} onClose={() => setSel(null)} />}
  </>
}
