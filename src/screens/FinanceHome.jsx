import { useState, useMemo } from 'react'
import { useApp, Kpi, Sec, fmt } from '../lib'
import Icon from '../Icon'
import { RoleHero, Task, Pipeline } from '../ui'
import { stamp, CountUp } from '../motion'
import NomModal from './NomModal'

const since = (n) => (n.submitted_at ? Math.max(0, Math.floor((Date.now() - new Date(n.submitted_at)) / 864e5)) : null)

// الشؤون الإدارية والمالية — الاعتماد: ترشيحات المبادر تصلها مباشرة
export default function FinanceHome({ go }) {
  const { me, year, noms, divName, rpc, reload, say } = useApp()
  const [sel, setSel] = useState(null); const [busy, setBusy] = useState(false); const [pick, setPick] = useState({}); const [tf, setTf] = useState('')
  const yr = useMemo(() => noms.filter((n) => n.year === year), [noms, year])
  const wait = yr.filter((n) => n.track === 'initiator' && n.status === 'review')
  const list = wait
  const chosen = list.filter((n) => pick[n.id]); const total = chosen.reduce((s, n) => s + Number(n.amount || 0), 0)
  const appr = yr.filter((n) => n.status === 'approved'); const sent = yr.filter((n) => n.status === 'to_pay'); const done = yr.filter((n) => n.status === 'honored')
  const sm = (l) => fmt(l.reduce((s, n) => s + Number(n.amount || 0), 0))
  const approvedInit = yr.filter((n) => n.track === 'initiator' && ['approved', 'to_pay', 'honored'].includes(n.status))
  const approve = async () => {
    if (!chosen.length) return say('حدّد ترشيحاً واحداً على الأقل')
    if (!window.confirm(`اعتماد ${chosen.length} ترشيح بإجمالي ${fmt(total)} ر.ع؟`)) return
    setBusy(true); let ok = 0
    for (const n of chosen) { try { await rpc('transition_nomination', { p_id: n.id, p_action: 'approve' }); ok++ } catch (e) { say(e.message || 'تعذّر الاعتماد'); break } }
    setBusy(false); setPick({}); await reload(); if (ok) { say(`اعتُمد ${ok} ترشيح`); stamp('تم الاعتماد') }
  }
  const all = list.length > 0 && list.every((n) => pick[n.id])
  return <>
    <RoleHero role="admin_fin" name={me.full_name} stat={[wait.length, wait.length === 1 ? 'ترشيح مبادر بانتظار اعتمادك' : 'ترشيحات مبادر بانتظار اعتمادك']} />
    <div className="grid g4 stg" style={{ marginTop: 14 }}>
      <Kpi i={0} icon="review" c="#0f446c" l="بانتظار اعتمادي" v={wait.length} s="ترشيح مبادر" />
      <Kpi i={1} icon="check" c="#43b987" l="معتمد المبادر هذه السنة" v={approvedInit.length} s={`${sm(approvedInit)} ر.ع`} />
      <Kpi i={2} icon="clock" c="#aa7f67" l="أقدم ترشيح منتظر" v={Math.max(0, ...wait.map((n) => since(n) ?? 0))} s="يوم" />
      <Kpi i={3} icon="shield" c="#00253e" l="جاهز للصرف" v={appr.length} s="معتمد بانتظار الإحالة" /></div>

    <Sec t="اعتماد ترشيحات المبادر"><span className="muted small">تصلك مباشرة من المديريات العامة. اعتمدها أو افتح الترشيح لإعادته بسبب.</span></Sec>
    <div className="card apstep" style={{ '--c': '#0f446c' }}>
      <div className="tw">{list.length ? <table><thead><tr><th><input type="checkbox" checked={all} onChange={(e) => setPick(e.target.checked ? Object.fromEntries(list.map((n) => [n.id, true])) : {})} /></th><th>الموظف</th><th>المبادرة</th><th>الجهة</th><th>الدورة</th><th>المبلغ</th><th>منذ</th><th /></tr></thead><tbody>
        {list.map((n) => <tr key={n.id}><td><input type="checkbox" checked={!!pick[n.id]} onChange={(e) => setPick({ ...pick, [n.id]: e.target.checked })} /></td><td>{n.emp_name}</td><td className="small">{n.initiative_title}</td><td className="small">{divName(n.division_id)}</td><td className="small">{['', 'الربع الأول', 'الربع الثاني', 'الربع الثالث', 'الربع الرابع'][n.period]}</td><td className="num"><b>{fmt(n.amount)}</b></td>
          <td className={since(n) > 5 ? 'late' : ''}>{since(n) == null ? '—' : since(n) === 0 ? 'اليوم' : `${since(n)} يوم`}</td><td><button className="btn s o" onClick={() => setSel(n)}>فتح</button></td></tr>)}</tbody></table> : <div className="empty"><Icon n="check" size={24} />لا ترشيحات مبادر بانتظار اعتمادك.</div>}</div>
      {list.length > 0 && <div className="stepft"><span className="muted small">المحدد: {chosen.length} · <b className="num"><CountUp value={total} /></b> ر.ع</span><button className="btn g" disabled={busy || !chosen.length} onClick={approve}><Icon n="check" size={16} />اعتماد المحدد</button></div>}
    </div>

    <Sec t="بعد الاعتماد"><span className="muted small">الإحالة للصرف وتأكيد الإيداع في شاشة «الصرف»</span></Sec>
    <Pipeline active="" onPick={() => go('payroll')} stages={[
      { k: 'approved', l: 'معتمد بانتظار الإحالة', n: appr.length, sum: sm(appr), icon: 'check', c: '#43b987' },
      { k: 'to_pay', l: 'أُحيل للصرف', n: sent.length, sum: sm(sent), icon: 'coin', c: '#aa7f67' },
      { k: 'honored', l: 'مكرَّم', n: done.length, sum: sm(done), icon: 'trophy', c: '#00253e' }]} />
    <div className="tasks stg" style={{ marginTop: 12 }}>
      <Task n={appr.length} label="معتمدة بانتظار الإحالة للصرف" icon="coin" onClick={() => go('payroll')} />
      <Task n={sent.length} label="أُحيلت وبانتظار تأكيد الإيداع" icon="trophy" onClick={() => go('payroll')} /></div>
    {sel && <NomModal nom={sel} onClose={() => setSel(null)} />}
  </>
}
