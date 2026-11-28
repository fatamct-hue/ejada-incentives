import { useMemo, useState } from 'react'
import { useApp, Kpi, Sec, TRACKS, APPROVED, ST, STN, periodName, shortName, fmt, fdate } from '../lib'
import Icon, { TRACK_ICON } from '../Icon'
import { RoleHero, Funnel, Task, Bars, Ring } from '../ui'
import DivisionBoard from './DivisionBoard'
import { CountUp } from '../motion'

// لوحة فريق الإجادة: مؤشرات وإحصاءات ومتابعة أداء المسارات عن بعد
export default function CommandHome({ go }) {
  const { me, year, noms, divisions, cycles, requests } = useApp()
  const [fl, setFl] = useState({ track: '', q: 0, gov: '' })
  const govs = [...new Set(divisions.map((d) => d.governorate).filter(Boolean))]
  const inQ = (n) => !fl.q || (n.track === 'innovator' ? n.period === Math.ceil(fl.q / 2) : n.period === fl.q)
  const yr = useMemo(() => noms.filter((n) => n.year === year && n.status !== 'draft' && (!fl.track || n.track === fl.track) && inQ(n)
    && (!fl.gov || divisions.find((d) => d.id === n.division_id)?.governorate === fl.gov)), [noms, year, fl, divisions])
  const all = useMemo(() => noms.filter((n) => n.year === year && n.status !== 'draft'), [noms, year])
  const c = (f) => yr.filter(f).length
  const pendReq = requests.filter((r) => r.status === 'pending').length
  const toHonor = all.filter((n) => n.status === 'to_pay').length; const back = all.filter((n) => n.status === 'needs_info').length
  const svcDivs = divisions.filter((d) => d.active && d.is_service)
  const stages = [['review', 'بانتظار اعتماد الجهة', '#0f446c'], ['approved', 'معتمد', '#43b987'], ['to_pay', 'أُحيل للصرف', '#aa7f67'], ['honored', 'تم التكريم', '#00253e']].map(([k, l, col]) => ({ k, l, c: col, n: c((n) => n.status === k) }))
  const nowQ = Math.ceil((new Date().getMonth() + 1) / 3); const curQ = year === new Date().getFullYear() ? nowQ : 0
  const missing = curQ ? svcDivs.filter((d) => !all.some((n) => n.track === 'service' && n.division_id === d.id && n.period === curQ)) : []
  const rank = divisions.filter((d) => !d.counted_in_parent).map((d) => ({ d, n: all.filter((n) => n.division_id === d.id && APPROVED.includes(n.status)).length })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 6)
  const hon = all.filter((n) => n.status === 'honored')
  const lastHon = [...hon].sort((a, b) => String(b.honored_on || '').localeCompare(String(a.honored_on || ''))).slice(0, 6)
  const tasks = [[toHonor, 'محالة للصرف بانتظار إيداع الشؤون المالية', 'trophy', 'reports'], [pendReq, 'طلبات انضمام بانتظار الاعتماد', 'users', 'settings']]
  const open = cycles.filter((x) => x.year === year && x.is_open).length
  const mine = (t) => yr.filter((n) => n.track === t)
  const q4 = [1, 2, 3, 4]
  return <>
    <RoleHero role="ejada" name={me.full_name} stat={[all.length, 'ترشيحاً واردة هذه السنة']} />
 {curQ > 0 && <div className="insight"><Icon n="spark" size={20} /><div><b>{missing.length ? `${missing.length} جهة من ${svcDivs.length} لم تُرشّح بعد في خدمة المستفيدين (${['', 'الربع الأول', 'الربع الثاني', 'الربع الثالث', 'الربع الرابع'][curQ]})` : `اكتمل ترشيح جميع جهات خدمة المستفيدين في ${['', 'الربع الأول', 'الربع الثاني', 'الربع الثالث', 'الربع الرابع'][curQ]}`}</b>
      {rank[0] && <div className="muted small">الأكثر اعتماداً هذه السنة: {rank[0].d.name} ({rank[0].n}).</div>}</div></div>}
    <div className="card flt" style={{ marginTop: 14 }}><Icon n="dash" size={18} style={{ color: 'var(--teal)' }} />
      <select value={fl.track} onChange={(e) => setFl({ ...fl, track: e.target.value })}><option value="">كل المسارات</option>{Object.entries(TRACKS).map(([k, t]) => <option key={k} value={k}>{t.short}</option>)}</select>
      <select value={fl.q} onChange={(e) => setFl({ ...fl, q: +e.target.value })}><option value={0}>السنة كاملة</option>{q4.map((x) => <option key={x} value={x}>{['', 'الربع الأول', 'الربع الثاني', 'الربع الثالث', 'الربع الرابع'][x]}</option>)}</select>
      <select value={fl.gov} onChange={(e) => setFl({ ...fl, gov: e.target.value })}><option value="">كل المحافظات</option>{govs.map((g) => <option key={g}>{g}</option>)}</select>
      <span className="muted small">المؤشرات تتبع المرشّحات أعلاه</span></div>
    <div className="grid g4 stg" style={{ marginTop: 14 }}>
      <Kpi i={0} icon="send" c="#0f446c" l="ترشيحات واردة" v={yr.length} />
      <Kpi i={1} icon="clock" c="#aa7f67" l="بانتظار اعتماد الجهات" v={c((n) => n.status === 'review')} />
      <Kpi i={2} icon="check" c="#43b987" l="معتمدة" v={c((n) => APPROVED.includes(n.status))} />
      <Kpi i={3} icon="trophy" c="#00253e" l="مُكرَّمون" v={c((n) => n.status === 'honored')} /></div>
    {(toHonor > 0 || pendReq > 0 || back > 0) && <><Sec t="يحتاج متابعتك" /><div className="tasks stg">{tasks.filter((t) => t[0] > 0).map(([n, l, ic, to]) => <Task key={l} n={n} label={l} icon={ic} onClick={() => go(to)} />)}
      {back > 0 && <Task n={back} label="ترشيحات أعادتها جهات الاعتماد للاستكمال" icon="alert" onClick={() => go('review')} tone="warn" />}</div></>}
    <Sec t="إحصاءات المكرَّمين"><span className="muted small">كل ما سُجّل تكريمه هذه السنة</span></Sec>
    <div className="grid g4 stg">
      <div className="card kpi halo" style={{ '--i': 0 }}><span className="kic"><Icon n="trophy" size={22} /></span><div className="l">إجمالي المكرَّمين</div><div className="v num"><CountUp value={hon.length} /></div><div className="s">{new Set(hon.map((n) => n.emp_no)).size} موظفاً</div></div>
      <Kpi i={1} icon="coin" c="#aa7f67" l="مبالغ التكريم" v={fmt(hon.reduce((s, n) => s + Number(n.amount || 0), 0))} s="ر.ع" />
      <Kpi i={2} icon="unit" c="#0f446c" l="جهات لها مكرَّم" v={new Set(hon.map((n) => n.division_id)).size} s={`من ${divisions.filter((d) => d.active && !d.counted_in_parent).length}`} />
      <Kpi i={3} icon="clock" c="#00827a" l="بانتظار الإيداع" v={all.filter((n) => n.status === 'to_pay').length} s="أُحيلت للصرف" /></div>
    <div className="grid g2 stg" style={{ marginTop: 14 }}>
      <div className="card"><h3>المكرَّمون حسب الربع والمسار</h3><Bars labels={['ر1', 'ر2', 'ر3', 'ر4']} series={[{ c: TRACKS.service.c, v: q4.map((p) => hon.filter((n) => n.track === 'service' && n.period === p).length) }, { c: TRACKS.initiator.c, v: q4.map((p) => hon.filter((n) => n.track === 'initiator' && n.period === p).length) }, { c: TRACKS.innovator.c, v: q4.map((p) => hon.filter((n) => n.track === 'innovator' && Math.ceil(n.period * 2) === p).length) }]} />
        <div className="legend">{Object.values(TRACKS).map((T) => <span key={T.short}><i style={{ background: T.c }} />{T.short}</span>)}</div></div>
      <div className="card"><h3>آخر المكرَّمين</h3><div className="honlist">{lastHon.length ? lastHon.map((n) => <div key={n.id} className="hli"><span className="hdot" style={{ background: TRACKS[n.track].c }} /><div><b>{n.emp_name}</b><div className="muted small">{divisions.find((d) => d.id === n.division_id)?.name} · {TRACKS[n.track].short}</div></div><span className="muted small num">{fdate(n.honored_on)}</span></div>) : <span className="muted">لا مكرَّمين بعد.</span>}</div></div></div>
    <Sec t="أداء المسارات" />
    <div className="grid g3 stg">{Object.entries(TRACKS).map(([k, T], i) => { const t = mine(k); const ap = t.filter((n) => APPROVED.includes(n.status)).length; const exp = k === 'service' ? svcDivs.length * 4 : k === 'innovator' ? 6 : 0
      return <div className="card trk lift" key={k} style={{ '--c': T.c, '--i': i }}><div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><div className="ic-box"><Icon n={TRACK_ICON[k]} size={26} /></div><div><h3 style={{ fontSize: 17 }}>{T.name}</h3><div className="muted small">يعتمده: {T.appr}</div></div></div>
        <div className="tmini"><div><b className="num">{t.length}</b><span>واردة</span></div><div><b className="num">{t.filter((n) => n.status === 'review').length}</b><span>بانتظار الاعتماد</span></div><div><b className="num">{ap}</b><span>معتمدة</span></div><div><b className="num">{t.filter((n) => n.status === 'honored').length}</b><span>مُكرَّم</span></div></div>
        {exp > 0 && !fl.q && <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}><Ring value={ap} max={exp} color={T.c}>{Math.round((ap / exp) * 100)}%</Ring><div className="muted small">{ap} من {exp} {k === 'service' ? 'جائزة (جهة × ربع)' : 'مراكز'}</div></div>}</div> })}</div>
    <div className="grid g2 stg" style={{ marginTop: 14 }}>
      <div className="card"><h3>مقارنة الأرباع — المعتمدون</h3><Bars labels={['ر1', 'ر2', 'ر3', 'ر4']} series={[{ c: TRACKS.service.c, v: q4.map((p) => all.filter((n) => n.track === 'service' && n.period === p && APPROVED.includes(n.status)).length) }, { c: TRACKS.initiator.c, v: q4.map((p) => all.filter((n) => n.track === 'initiator' && n.period === p && APPROVED.includes(n.status)).length) }]} />
        <div className="legend"><span><i style={{ background: TRACKS.service.c }} />خدمة المستفيدين</span><span><i style={{ background: TRACKS.initiator.c }} />المبادر</span></div></div>
      <div className="card"><h3>الجهات الأكثر اعتماداً</h3><div style={{ marginTop: 10 }}>{rank.length ? rank.map((x) => <div className="ur" key={x.d.id}><span className="un">{x.d.name}</span><span className="ub"><i style={{ width: `${(x.n / rank[0].n) * 100}%` }} /></span><span className="num uv">{x.n}</span></div>) : <span className="muted">لا اعتمادات بعد.</span>}</div></div></div>
    <Sec t="مسار الترشيحات" /><div className="card"><Funnel stages={stages} onPick={() => go('review')} /></div>
    <Sec t="لوحة الجهات"><span className="muted small">حالة كل جهة في المسارات الثلاثة · {open} دورة مفتوحة</span></Sec>
    <DivisionBoard />
  </>
}
