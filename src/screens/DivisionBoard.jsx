import { useMemo, useState } from 'react'
import { useApp, TRACKS, fmt, periodName } from '../lib'
import Icon, { TRACK_ICON } from '../Icon'
import NomModal from './NomModal'

// لوحة الجهات: خريطة حرارية متكاملة لحالة كل جهة في المسارات الثلاثة
const ORDER = ['honored', 'to_pay', 'approved', 'review', 'needs_info']
const SC = { honored: ['#00253e', 'trophy', 'مكرَّم'], to_pay: ['#aa7f67', 'coin', 'أُحيل للصرف'], approved: ['#43b987', 'check', 'معتمد'], review: ['#6f92b4', 'clock', 'بانتظار الاعتماد'], needs_info: ['#d9a441', 'alert', 'يحتاج استكمال'] }
const best = (l) => [...l].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status))[0]

function Cell({ list, na, label, onOpen }) {
  if (na) return <span className="hc na" title="المسار غير متاح لهذه الجهة"><Icon n="lock" size={12} /></span>
  if (!list.length) return <span className="hc none" title={`${label}: لا ترشيح`} />
  const b = best(list); const [c, ic, t] = SC[b.status]
  return <button className={`hc ${b.status}`} style={{ '--c': c }} title={`${label}: ${t}${list.length > 1 ? ` (${list.length} ترشيحات)` : ''} — ${b.emp_name}`} onClick={() => onOpen(b)}>
    <Icon n={ic} size={14} />{list.length > 1 && <sup>{list.length}</sup>}</button>
}

export default function DivisionBoard() {
  const { year, noms, divisions } = useApp()
  const [view, setView] = useState('all'); const [sort, setSort] = useState('done'); const [sel, setSel] = useState(null)
  const rows = useMemo(() => {
    const yr = noms.filter((n) => n.year === year && n.status !== 'draft')
    const r = divisions.filter((d) => d.active && !d.counted_in_parent).map((d) => {
      const dn = yr.filter((n) => n.division_id === d.id); const g = (t, p) => dn.filter((n) => n.track === t && n.period === p)
      const honored = dn.filter((n) => n.status === 'honored').length; const adv = dn.filter((n) => ['approved', 'to_pay', 'honored'].includes(n.status)).length
      return { d, g, honored, adv, amount: dn.filter((n) => ['approved', 'to_pay', 'honored'].includes(n.status)).reduce((s, n) => s + Number(n.amount || 0), 0), total: dn.length }
    })
    return r.sort((a, b) => (sort === 'name' ? a.d.name.localeCompare(b.d.name) : b.honored - a.honored || b.adv - a.adv || a.d.name.localeCompare(b.d.name)))
  }, [noms, divisions, year, sort])
  const counts = useMemo(() => Object.fromEntries(ORDER.map((s) => [s, noms.filter((n) => n.year === year && n.status === s).length])), [noms, year])
  const show = (t) => view === 'all' || view === t
  const Q = [1, 2, 3, 4]
  return <>
    <div className="card dboard">
      <div className="dbtop">
        <div className="seg">{[['all', 'الكل'], ['service', 'خدمة المستفيدين'], ['initiator', 'المبادر'], ['innovator', 'المبتكر']].map(([k, l]) => <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{l}</button>)}</div>
        <div className="seg">{[['done', 'الأكثر إنجازاً'], ['name', 'أبجدياً']].map(([k, l]) => <button key={k} className={sort === k ? 'on' : ''} onClick={() => setSort(k)}>{l}</button>)}</div>
      </div>
      <div className="dlegend">{ORDER.map((s) => <span key={s}><i className={`hc ${s}`} style={{ '--c': SC[s][0] }}><Icon n={SC[s][1]} size={12} /></i>{SC[s][2]} <b className="num">{counts[s]}</b></span>)}<span><i className="hc none" />لا ترشيح</span><span><i className="hc na"><Icon n="lock" size={11} /></i>غير متاح</span></div>
      <div className="tw dtw"><table className="matrix dtab"><thead>
        <tr><th rowSpan="2" className="dn">الجهة</th>
          {show('service') && <th colSpan="4"><Icon n={TRACK_ICON.service} size={14} /> خدمة المستفيدين</th>}
          {show('initiator') && <th colSpan="4"><Icon n={TRACK_ICON.initiator} size={14} /> المبادر</th>}
          {show('innovator') && <th colSpan="2"><Icon n={TRACK_ICON.innovator} size={14} /> المبتكر</th>}
          <th rowSpan="2">مكرَّم</th><th rowSpan="2">المعتمد (ر.ع)</th><th rowSpan="2">الإنجاز</th></tr>
        <tr>{show('service') && Q.map((q) => <th key={'s' + q}>ر{q}</th>)}{show('initiator') && Q.map((q) => <th key={'i' + q}>ر{q}</th>)}{show('innovator') && [1, 2].map((h) => <th key={'v' + h}>ن{h}</th>)}</tr></thead>
        <tbody>{rows.map(({ d, g, honored, adv, amount, total }) => { const exp = (d.is_service ? 4 : 0) + 4
          const pct = Math.min(100, Math.round((adv / Math.max(1, exp)) * 100))
          return <tr key={d.id}><td className="dn">{d.name}</td>
            {show('service') && Q.map((q) => <td key={'s' + q}><Cell list={g('service', q)} na={!d.is_service} label={`خدمة المستفيدين · ${periodName('service', q)}`} onOpen={setSel} /></td>)}
            {show('initiator') && Q.map((q) => <td key={'i' + q}><Cell list={g('initiator', q)} label={`المبادر · ${periodName('initiator', q)}`} onOpen={setSel} /></td>)}
            {show('innovator') && [1, 2].map((h) => <td key={'v' + h}><Cell list={g('innovator', h)} label={`المبتكر · ${periodName('innovator', h)}`} onOpen={setSel} /></td>)}
            <td className="num"><b>{honored || '·'}</b></td><td className="num">{amount ? fmt(amount) : '·'}</td>
            <td><span className="mbar" title={`${adv} من ${exp} فرصة`}><i style={{ width: `${pct}%` }} /></span></td></tr> })}</tbody></table></div>
      <div className="muted small" style={{ marginTop: 8 }}>اضغط على أي خلية لفتح الترشيح. الخلية تعرض أقرب حالة إنجاز في الدورة؛ والرقم الصغير عدد الترشيحات إن تعددت. شريط الإنجاز = المعتمد ÷ الفرص المتاحة للجهة (4 أرباع للمبادر، و4 للخدمة إن كانت مشمولة).</div>
    </div>
    {sel && <NomModal nom={sel} onClose={() => setSel(null)} />}
  </>
}
