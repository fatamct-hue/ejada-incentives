import { useState, useEffect, useMemo } from 'react'
import { useApp, Kpi, Sec, TRACKS, periodName, fmt, fdate, Tk } from '../lib'
import Icon from '../Icon'
import { RoleHero } from '../ui'
import { burst } from '../motion'
import NomModal from './NomModal'

const since = (n) => (n.submitted_at ? Math.max(0, Math.floor((Date.now() - new Date(n.submitted_at)) / 864e5)) : null)

// الشؤون الإدارية والمالية: إجراءان منفصلان — (1) اعتماد ترشيحات المبادر، (2) الإحالة للصرف لكل ما اعتُمد في المسارات الثلاثة
export default function FinanceHome({ go }) {
  const { me, year, noms, divName, rpc, reload, say } = useApp()
  const [sel, setSel] = useState(null); const [rows, setRows] = useState([]); const [busy, setBusy] = useState(false)
  const [p1, setP1] = useState({}); const [p2, setP2] = useState({}); const [p3, setP3] = useState({}); const [dd, setDd] = useState(new Date().toISOString().slice(0, 10)); const [tf, setTf] = useState(''); const [qf, setQf] = useState(0)
  useEffect(() => { rpc('budget_table', { p_year: year }).then((r) => setRows(r || [])).catch(() => {}) }, [year, noms])
  const yr = useMemo(() => noms.filter((n) => n.year === year), [noms, year])
  const sum = (k) => rows.reduce((s, r) => s + Number(r[k]), 0)
  const wait = yr.filter((n) => n.track === 'initiator' && n.status === 'review')
  const inQ = (n) => !qf || (n.track === 'innovator' ? n.period === Math.ceil(qf / 2) : n.period === qf)
  const ready = yr.filter((n) => n.status === 'approved' && (!tf || n.track === tf) && inQ(n))
  const sent = yr.filter((n) => n.status === 'to_pay'); const done = yr.filter((n) => n.status === 'honored')
  const c1 = wait.filter((n) => p1[n.id]); const c2 = ready.filter((n) => p2[n.id]); const c3 = sent.filter((n) => p3[n.id])
  const tot = (l) => l.reduce((s, n) => s + Number(n.amount || 0), 0)
  const todo = wait.length + yr.filter((n) => n.status === 'approved').length + sent.length
  const run = async (list, action, msg, setP, date) => {
    if (!list.length) return say('حدّد ترشيحاً واحداً على الأقل')
    if (!window.confirm(`${msg} لعدد ${list.length}؟`)) return
    setBusy(true); let ok = 0
    for (const n of list) { try { await rpc('transition_nomination', { p_id: n.id, p_action: action, p_date: date || null }); ok++ } catch (e) { say(e.message || 'تعذّر التنفيذ'); break } }
    setBusy(false); setP({}); await reload(); if (ok) { say(`تم تنفيذ ${ok} ترشيح`); burst() }
  }
  const all1 = wait.length > 0 && wait.every((n) => p1[n.id]); const all2 = ready.length > 0 && ready.every((n) => p2[n.id]); const all3 = sent.length > 0 && sent.every((n) => p3[n.id])
  const top = [...rows].sort((a, b) => b.allocation - a.allocation).slice(0, 8)
  return <>
    <RoleHero role="admin_fin" name={me.full_name} stat={[todo, todo === 1 ? 'إجراء مالي بانتظارك' : 'إجراءات مالية بانتظارك']} />
    <div className="grid g4 stg" style={{ marginTop: 14 }}>
      <Kpi i={0} icon="coin" c="#aa7f67" l="إجمالي مخصصات المبادر" v={fmt(sum('allocation'))} s="ر.ع" />
      <Kpi i={1} icon="check" c="#43b987" l="معتمد المبادر" v={fmt(sum('q1') + sum('q2') + sum('q3') + sum('q4'))} s="ر.ع" />
      <Kpi i={2} icon="download" c="#0f446c" l="أُحيل للصرف (كل المسارات)" v={fmt(tot(sent) + tot(done))} s="ر.ع" />
      <Kpi i={3} icon="shield" c="#00253e" l="رصيد المبادر المتاح" v={fmt(sum('balance'))} s="ر.ع" /></div>

    <div className="grid g2 stg" style={{ marginTop: 18, alignItems: 'start' }}>
      <div className="card apstep" style={{ '--c': '#0f446c' }}>
        <div className="stephd"><span className="stn">1</span><div><h3>اعتماد ترشيحات المبادر</h3><div className="muted small">تصلك مباشرة من المديريات العامة. اعتمدها أو أعدها بسبب.</div></div><span className="lc num">{wait.length}</span></div>
        <div className="tw">{wait.length ? <table><thead><tr><th><input type="checkbox" checked={all1} onChange={(e) => setP1(e.target.checked ? Object.fromEntries(wait.map((n) => [n.id, true])) : {})} /></th><th>الموظف</th><th>الجهة</th><th>المبلغ</th><th>منذ</th><th /></tr></thead><tbody>
          {wait.map((n) => <tr key={n.id}><td><input type="checkbox" checked={!!p1[n.id]} onChange={(e) => setP1({ ...p1, [n.id]: e.target.checked })} /></td><td>{n.emp_name}<div className="muted small">{n.initiative_title}</div></td><td className="small">{divName(n.division_id)}</td><td className="num"><b>{fmt(n.amount)}</b></td>
            <td className={since(n) > 5 ? 'late' : ''}>{since(n) == null ? '—' : since(n) === 0 ? 'اليوم' : `${since(n)} يوم`}</td><td><button className="btn s o" onClick={() => setSel(n)}>فتح</button></td></tr>)}</tbody></table> : <div className="empty"><Icon n="check" size={24} />لا ترشيحات مبادر بانتظار اعتمادك.</div>}</div>
        {wait.length > 0 && <div className="stepft"><span className="muted small">المحدد: {c1.length} · {fmt(tot(c1))} ر.ع</span><button className="btn g" disabled={busy || !c1.length} onClick={() => run(c1, 'approve', 'اعتماد الترشيحات المحددة', setP1)}><Icon n="check" size={16} />اعتماد المحدد</button></div>}
      </div>

      <div className="card apstep" style={{ '--c': '#aa7f67' }}>
        <div className="stephd"><span className="stn">2</span><div><h3>الإحالة للصرف</h3><div className="muted small">كل ما اعتُمد: المبادر (من اعتمادك)، وخدمة المستفيدين والمبتكر (من التطوير والدراسات).</div></div><span className="lc num">{ready.length}</span></div>
        <div className="flt" style={{ margin: '4px 0 8px' }}>
          <select value={tf} onChange={(e) => { setTf(e.target.value); setP2({}) }}><option value="">كل المسارات</option>{Object.entries(TRACKS).map(([k, T]) => <option key={k} value={k}>{T.short}</option>)}</select>
          <select value={qf} onChange={(e) => { setQf(+e.target.value); setP2({}) }}><option value={0}>السنة كاملة</option>{[1, 2, 3, 4].map((x) => <option key={x} value={x}>{periodName('service', x)}</option>)}</select></div>
        <div className="tw">{ready.length ? <table><thead><tr><th><input type="checkbox" checked={all2} onChange={(e) => setP2(e.target.checked ? Object.fromEntries(ready.map((n) => [n.id, true])) : {})} /></th><th>الموظف</th><th>الجهة</th><th>المسار</th><th>المبلغ</th><th /></tr></thead><tbody>
          {ready.map((n) => <tr key={n.id}><td><input type="checkbox" checked={!!p2[n.id]} onChange={(e) => setP2({ ...p2, [n.id]: e.target.checked })} /></td><td>{n.emp_name}</td><td className="small">{divName(n.division_id)}</td><td><Tk t={n.track} /></td><td className="num"><b>{fmt(n.amount)}</b></td><td><button className="btn s o" onClick={() => setSel(n)}>فتح</button></td></tr>)}</tbody></table> : <div className="empty"><Icon n="check" size={24} />لا حوافز معتمدة بانتظار الإحالة.</div>}</div>
        <div className="stepft"><span className="muted small">المحدد: {c2.length} · {fmt(tot(c2))} ر.ع</span>
          <button className="btn o" onClick={() => go('payroll')}><Icon n="download" size={16} />كشف الإحالة (Excel / طباعة)</button>
          <button className="btn" disabled={busy || !c2.length} onClick={() => run(c2, 'to_pay', 'تصنيف الترشيحات المحددة «أُحيلت للصرف»', setP2)}><Icon n="coin" size={16} />إحالة المحدد للصرف</button></div>
      </div>
    </div>

    <div className="card apstep" style={{ '--c': '#00253e', marginTop: 14 }}>
      <div className="stephd"><span className="stn">3</span><div><h3>تأكيد الإيداع وتسجيل «مكرَّم»</h3><div className="muted small">بعد إيداع المبلغ في حساب الموظف، سجّل ذلك هنا فتتحول حالته إلى «مكرَّم» ويظهر في المؤشرات وصفحة مدير جهته.</div></div><span className="lc num">{sent.length}</span></div>
      <div className="tw">{sent.length ? <table><thead><tr><th><input type="checkbox" checked={all3} onChange={(e) => setP3(e.target.checked ? Object.fromEntries(sent.map((n) => [n.id, true])) : {})} /></th><th>الموظف</th><th>الجهة</th><th>المسار</th><th>الدورة</th><th>المبلغ</th><th>أُحيل في</th></tr></thead><tbody>
        {sent.map((n) => <tr key={n.id}><td><input type="checkbox" checked={!!p3[n.id]} onChange={(e) => setP3({ ...p3, [n.id]: e.target.checked })} /></td><td>{n.emp_name}</td><td className="small">{divName(n.division_id)}</td><td><Tk t={n.track} /></td><td className="small">{n.rank ? `المركز ${n.rank} · ` : ''}{periodName(n.track, n.period)}</td><td className="num"><b>{fmt(n.amount)}</b></td><td className="small">{fdate(n.paid_on)}</td></tr>)}</tbody></table> : <div className="empty"><Icon n="check" size={24} />لا حوافز بانتظار تأكيد الإيداع.</div>}</div>
      <div className="stepft"><span className="muted small">المحدد: {c3.length} · {fmt(tot(c3))} ر.ع · مكرَّم حتى الآن: {done.length}</span>
        <label className="small" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>تاريخ الإيداع <input type="date" value={dd} onChange={(e) => setDd(e.target.value)} /></label>
        <button className="btn g" disabled={busy || !c3.length} onClick={() => run(c3, 'honor', 'تأكيد إيداع المبالغ وتسجيل المكرَّمين', setP3, dd)}><Icon n="trophy" size={16} />تأكيد الإيداع — مكرَّم</button></div>
    </div>

    <Sec t="استهلاك المخصصات"><button className="btn s o" onClick={() => go('budget')}>التفاصيل الكاملة</button></Sec>
    <div className="card">{top.length ? top.map((r) => { const used = r.q1 + r.q2 + r.q3 + r.q4; const pct = r.allocation ? Math.min(100, (used / r.allocation) * 100) : 0
      return <div className="ur" key={r.division_id}><span className="un">{r.division_name}</span><span className="ub"><i style={{ width: `${pct}%` }} /></span><span className="num uv">{fmt(used)} / {fmt(r.allocation)}</span></div> }) : <span className="muted">أدخل العدد المعتمد وأعداد التقسيمات لتظهر المخصصات.</span>}</div>
    {sel && <NomModal nom={sel} onClose={() => setSel(null)} />}
  </>
}
