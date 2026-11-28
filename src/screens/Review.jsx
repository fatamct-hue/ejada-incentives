import { useEffect, useState } from 'react'
import { useApp, Pill, Tk, periodName, approverOf, Sec, ROLE_META } from '../lib'
import Icon from '../Icon'
import NomModal from './NomModal'
import { burst } from '../motion'

const TABS = {
  ejada: [['rev', 'بانتظار اعتماد الجهة', (n) => n.status === 'review'], ['ret', 'معادة', (n) => n.status === 'needs_info'], ['hon', 'محالة للصرف بانتظار التكريم', (n) => n.status === 'to_pay'], ['okk', 'معتمدة', (n) => n.status === 'approved'], ['done', 'مكرَّم', (n) => n.status === 'honored'], ['all', 'الكل', (n) => n.status !== 'draft']],
  dev: [['wait', 'بانتظار الاعتماد', (n) => n.status === 'review'], ['done', 'المعتمدة', (n) => ['approved', 'to_pay', 'honored'].includes(n.status)]],
  admin_fin: [['wait', 'بانتظار الاعتماد', (n) => n.status === 'review' && n.track === 'initiator'], ['appr', 'معتمدة للإحالة', (n) => n.status === 'approved'],
    ['pay', 'محالة للصرف', (n) => n.status === 'to_pay'], ['done', 'مكرَّم', (n) => n.status === 'honored']],
}
export default function Review() {
  const { me, year, noms, divName, rpc, reload, say } = useApp()
  const tabs = TABS[me.role]; const [tab, setTab] = useState(tabs[0][0]); const [sel, setSel] = useState(null); const [conf, setConf] = useState([]); const [pick, setPick] = useState({}); const [hd, setHd] = useState(new Date().toISOString().slice(0, 10)); const [busy, setBusy] = useState(false)
  useEffect(() => { if (me.role === 'ejada') rpc('find_conflicts', { p_year: year }).then((r) => setConf(r || [])).catch(() => {}) }, [year, noms])
  const f = tabs.find((t) => t[0] === tab)[2]
  const rows = noms.filter((n) => n.year === year && f(n))
  const emps = [...new Set(conf.map((c) => c.emp_no))]
  const M = ROLE_META[me.role]
  const bulk = me.role === 'ejada' && tab === 'hon'
  const chosen = rows.filter((n) => pick[n.id])
  const honor = async () => {
    if (!chosen.length) return say('حدّد من تم تكريمهم أولاً')
    if (!window.confirm(`تسجيل تكريم ${chosen.length} في النظام بتاريخ ${hd}؟`)) return
    setBusy(true); let ok = 0
    for (const n of chosen) { try { await rpc('transition_nomination', { p_id: n.id, p_action: 'honor', p_date: hd }); ok++ } catch (e) { say(e.message || 'تعذّر التسجيل'); break } }
    setBusy(false); setPick({}); await reload(); if (ok) { say(`سُجّل تكريم ${ok} وظهر في المؤشرات`); burst() }
  }
  return <>
    <div className="card rolebar" style={{ '--c': M.c }}><Icon n={M.icon} size={22} /><div><b>{M.title}</b><div className="muted small">{M.duties.join(' · ')}</div></div></div>
    {emps.length > 0 && <div className="alert w" style={{ marginBottom: 12 }}><div><b>تعارض مسارات:</b> {emps.length} موظف مرشحون في أكثر من مسار هذه السنة.
      {emps.map((e) => { const rs = conf.filter((c) => c.emp_no === e); return <div key={e} className="small">{rs[0].emp_name} ({e}): {rs.map((r, i) => <span key={i}>{r.track} {periodName(r.track, r.period)} — </span>)}
        {rs.map((r) => <button key={r.nomination_id} className="btn s o" style={{ marginInlineStart: 4 }} onClick={async () => { await rpc('resolve_conflict', { p_keep: r.nomination_id, p_note: 'تعارض مسار' }); location.reload() }}>إبقاء {r.track}</button>)}</div> })}</div></div>}
    <div className="tabs">{tabs.map(([k, l, fn]) => <button key={k} className={`btn s ${k === tab ? '' : 'o'}`} onClick={() => { setTab(k); setPick({}) }}>{l} ({noms.filter((n) => n.year === year && fn(n)).length})</button>)}</div>
    {bulk && <div className="card flt" style={{ marginBottom: 10 }}><Icon n="trophy" size={20} style={{ color: 'var(--sand)' }} /><b>تسجيل التكريم</b><span className="muted small">حدّد من أقيم تكريمهم ثم سجّل التاريخ، فتتحول حالتهم إلى «مكرَّم» وتظهر في المؤشرات.</span>
      <input type="date" value={hd} onChange={(e) => setHd(e.target.value)} /><button className="btn g" disabled={busy || !chosen.length} onClick={honor}><Icon n="check" size={16} />تسجيل تكريم المحدد ({chosen.length})</button></div>}
    <div className="card tw"><table><thead><tr>{bulk && <th><input type="checkbox" checked={rows.length > 0 && rows.every((n) => pick[n.id])} onChange={(e) => setPick(e.target.checked ? Object.fromEntries(rows.map((n) => [n.id, true])) : {})} /></th>}<th>الموظف</th><th>الجهة</th><th>المسار</th><th>الدورة</th><th>الحالة</th><th /></tr></thead><tbody>
      {rows.map((n) => <tr key={n.id}>{bulk && <td><input type="checkbox" checked={!!pick[n.id]} onChange={(e) => setPick({ ...pick, [n.id]: e.target.checked })} /></td>}<td>{n.emp_name}</td><td>{divName(n.division_id)}</td><td><Tk t={n.track} /></td><td>{periodName(n.track, n.period)}</td><td><Pill s={n.status} /></td>
        <td><button className="btn s t" onClick={() => setSel(n)}>فتح</button></td></tr>)}
      {!rows.length && <tr><td colSpan="7" className="muted">لا توجد عناصر.</td></tr>}</tbody></table></div>
    {sel && <NomModal nom={sel} onClose={() => setSel(null)} />}
  </>
}
