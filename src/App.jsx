import { Component, useEffect, useState } from 'react'
import { sb, configured } from './supabase'
import { Provider, useApp, ROLES, ROLE_META, asset, shortName } from './lib'
import Icon from './Icon'
import { useGlobalFx } from './motion'
import Landing from './Landing'
import CommandHome from './screens/CommandHome'
import ApprovalHome from './screens/ApprovalHome'
import FinanceHome from './screens/FinanceHome'
import MyHome from './screens/MyHome'
import Form from './screens/Form'
import Innovator from './screens/Innovator'
import Review from './screens/Review'
import Budget from './screens/Budget'
import Reports from './screens/Reports'
import Settings from './screens/Settings'
import Criteria from './screens/Criteria'
import Employees from './screens/Employees'
import Payroll from './screens/Payroll'

const NAV = [
  ['home', 'home', { dg: 'الرئيسية', ejada: 'المؤشرات', dev: 'الاعتماد', admin_fin: 'الاعتماد والصرف' }],
  ['service', 'service', { dg: 'استمارة خدمة المستفيدين' }],
  ['initiator', 'spark', { dg: 'استمارة المبادر' }],
  ['review', 'review', { ejada: 'متابعة الترشيحات' }],
  ['payroll', 'coin', { admin_fin: 'كشف الإحالة للصرف' }],
  ['innovator', 'bulb', { ejada: 'نتائج المبتكر' }],
  ['budget', 'coin', { ejada: 'الميزانية', admin_fin: 'الميزانية والمخصصات' }],
  ['employees', 'users', { admin_fin: 'سجل الموظفين' }],
  ['criteria', 'form', { dev: 'معايير التقييم', admin_fin: 'معايير التقييم' }],
  ['reports', 'report', { ejada: 'التقارير والتكريم' }],
  ['settings', 'gear', { ejada: 'الإعدادات' }],
]

class Boundary extends Component {
  state = { err: null }
  static getDerivedStateFromError(err) { return { err } }
  componentDidCatch(err) { console.error(err) }
  render() {
    if (!this.state.err) return this.props.children
    return <div className="card" style={{ maxWidth: 560, margin: '40px auto', textAlign: 'center' }}><Icon n="alert" size={34} style={{ color: 'var(--danger)', margin: 'auto' }} />
      <h3 style={{ margin: '8px 0' }}>تعذّر عرض هذه الشاشة</h3><div className="muted small" dir="ltr" style={{ wordBreak: 'break-word' }}>{String(this.state.err.message || this.state.err)}</div>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 12 }}><button className="btn t" onClick={() => { location.hash = 'home'; location.reload() }}>الرئيسية</button><button className="btn o" onClick={() => location.reload()}>إعادة التحميل</button></div></div>
  }
}

function Palette({ items, go, onClose }) {
  const [q, setQ] = useState(''); const [i, setI] = useState(0)
  const list = items.filter((n) => n[1].includes(q.trim()))
  const pick = (n) => { go(n[0]); onClose() }
  return <div className="authov" onClick={onClose}><div className="card pal" onClick={(e) => e.stopPropagation()}>
    <input autoFocus placeholder="انتقل إلى شاشة…" value={q} onChange={(e) => { setQ(e.target.value); setI(0) }}
      onKeyDown={(e) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowDown') setI((x) => Math.min(x + 1, list.length - 1)); if (e.key === 'ArrowUp') setI((x) => Math.max(x - 1, 0)); if (e.key === 'Enter' && list[i]) pick(list[i]) }} />
    {list.map((n, k) => <button key={n[0]} className={k === i ? 'on' : ''} onMouseEnter={() => setI(k)} onClick={() => pick(n)}><Icon n={n[3]} size={18} />{n[1]}</button>)}
    {!list.length && <div className="muted small" style={{ padding: 10 }}>لا نتائج</div>}</div></div>
}

function ViewAs() {
  const { me, divisions, rpc } = useApp()
  const [busy, setBusy] = useState(false)
  const go = async (role, d) => { setBusy(true); try { await rpc('set_view_as', { p_role: role, p_division: d || null }); location.hash = 'home'; location.reload() } catch { setBusy(false) } }
  const opts = [['ejada', 'فريق الإجادة', 'shield'], ['dev', 'جهة اعتماد: التطوير والدراسات', 'review'], ['admin_fin', 'جهة اعتماد: الشؤون الإدارية والمالية', 'coin']]
  return <details className="role viewas" open={me.role !== 'ejada'}><summary><Icon n="shield" size={14} /> وضع العرض (مشرف أعلى)<span className="vcur">{ROLE_META[me.role].title}</span></summary>
    <div className="vhint">شاهد المنصة بصفة:</div>
    {opts.map(([r, l, ic]) => <button key={r} disabled={busy} className={`vbtn ${me.role === r ? 'on' : ''}`} onClick={() => go(r)}><Icon n={ic} size={16} />{l}</button>)}
    <select className={`vsel ${me.role === 'dg' ? 'on' : ''}`} disabled={busy} value={me.role === 'dg' ? me.division_id || '' : ''} onChange={(e) => e.target.value && go('dg', e.target.value)}>
      <option value="">مدير عام — اختر التقسيم</option>{divisions.filter((d) => d.active).map((d) => <option key={d.id} value={d.id}>{shortName(d.name)}</option>)}</select>
    {me.role !== 'ejada' && <button className="vbtn reset" disabled={busy} onClick={() => go(null)}><Icon n="arrow" size={16} />العودة لوضعي الأصلي</button>}</details>
}

function Shell() {
  const { me, year, setYear, years, toast, loaded, divisions, requests, noms, say } = useApp()
  const [page, setPage] = useState((location.hash || '#home').slice(1).split('?')[0])
  const [open, setOpen] = useState(false); const [pal, setPal] = useState(false)
  useGlobalFx()
  useEffect(() => { const h = () => setPage((location.hash || '#home').slice(1).split('?')[0]); addEventListener('hashchange', h); return () => removeEventListener('hashchange', h) }, [])
  const myDiv = divisions.find((d) => d.id === me.division_id)
  const lockedService = me.role === 'dg' && !myDiv?.is_service
  const nav = NAV.filter((n) => n[2][me.role]).map(([k, ic, lb]) => [k, lb[me.role], null, ic, k === 'service' && lockedService])
  const pendReq = (requests || []).filter((r) => r.status === 'pending').length
  const go = (p) => { location.hash = p; setOpen(false) }
  const cur = nav.find((n) => n[0] === page && !n[4]) || nav[0]
  const yrN = noms.filter((n) => n.year === year)
  const bell = { dg: yrN.filter((n) => n.status === 'needs_info').length, ejada: yrN.filter((n) => n.status === 'to_pay').length + pendReq,
    dev: yrN.filter((n) => n.status === 'review' && n.track !== 'initiator').length, admin_fin: yrN.filter((n) => (n.track === 'initiator' && n.status === 'review') || n.status === 'approved').length }[me.role] || 0
  const bellTo = me.role === 'ejada' ? (pendReq ? 'settings' : 'review') : 'home'
  useEffect(() => {
    const el = document.querySelector('.main'); if (!el) return; let raf
    const run = () => el.querySelectorAll('.tw table:not(.matrix)').forEach((t) => { const hs = [...t.querySelectorAll('thead th')].map((h) => h.textContent.trim()); t.querySelectorAll('tbody tr').forEach((tr) => [...tr.children].forEach((td, i) => { const v = hs[i] || ''; if (td.dataset.label !== v) td.dataset.label = v })) })
    const mo = new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(run) }); mo.observe(el, { childList: true, subtree: true }); run(); return () => mo.disconnect()
  }, [])
  useEffect(() => { const h = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPal((x) => !x) } }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [])
  useEffect(() => { document.title = `${cur[1]} · منصة حوافز الإجادة المؤسسية` }, [cur[1]])
  const initials = (me.full_name || '؟').trim().split(/\s+/).map((w) => w.replace(/^ال/, '')).filter(Boolean).slice(0, 2).map((w) => w[0]).join('')
  const S = { home: { dg: MyHome, ejada: CommandHome, dev: ApprovalHome, admin_fin: FinanceHome }[me.role], service: Form, initiator: Form, innovator: Innovator, review: Review, budget: Budget, reports: Reports, settings: Settings, criteria: Criteria, employees: Employees, payroll: Payroll }[cur[0]]
  return <div className="app">
    {pal && <Palette items={nav.filter((n) => !n[4])} go={go} onClose={() => setPal(false)} />}
    {open && <div className="scrim" onClick={() => setOpen(false)} />}
    <aside className={`side ${open ? 'open' : ''}`}>
      <img src={asset('brand/logo-horizontal-white.png')} alt="وزارة الإسكان والتخطيط العمراني" style={{ width: '100%' }} />
      <div className="brand">منصة حوافز الإجادة المؤسسية</div>
      <nav className="nav">{nav.map(([k, l, , ic, lock]) => lock
        ? <a key={k} href="#home" className="locked" title="هذا المسار غير مشمول لتقسيمك" onClick={(e) => { e.preventDefault(); say('مسار خدمة المستفيدين متاح للجهات المستحقة فقط، وتقسيمك غير مشمول به.') }}><Icon n={ic} />{l}<Icon n="lock" size={15} className="lk" /></a>
        : <a key={k} href={'#' + k} className={cur[0] === k ? 'on' : ''} onClick={() => setOpen(false)}><Icon n={ic} />{l}{k === 'settings' && pendReq > 0 && <span className="nbadge">{pendReq}</span>}</a>)}</nav>
      <button className="btn o s signout" onClick={() => sb.auth.signOut()}><Icon n="out" size={14} />تسجيل الخروج</button>
      {me.is_super && <ViewAs />}
      {import.meta.env.VITE_DEMO === '1' && !me.is_super && <div className="role"><label>معاينة بالأدوار (بيانات وهمية)</label>
        {[['ejada', 'فريق الإجادة'], ['dg', 'مدير عام'], ['dev', 'التطوير والدراسات'], ['fin', 'الشؤون المالية']].map(([r, l]) => <a key={r} href={'?role=' + r + location.hash} style={{ display: 'block', color: '#4ad6ed', padding: '3px 0' }}>{l}</a>)}</div>}
      <div style={{ flex: 1 }} />
      <img src={asset('brand/ejada-logo-white.png')} alt="إجادة" style={{ width: 120, alignSelf: 'flex-start', opacity: .9 }} />
      <img src={asset('brand/slogan-2line-white.png')} alt="نتقدّم بثقة، وبالثقة" style={{ width: 150 }} />
    </aside>
    <div className="main">
      <div className="topbar"><button className="btn o s mtop" onClick={() => setOpen(!open)}><Icon n="menu" size={18} /></button>
        <h1><Icon n={cur[3]} size={24} />{cur[1]}</h1>
        <div className="yr">السنة <select value={year} onChange={(e) => setYear(+e.target.value)}>{years.map((y) => <option key={y.year}>{y.year}</option>)}</select></div>
        <button className="bellbtn" onClick={() => setPal(true)} title="بحث سريع (Ctrl+K)" aria-label="بحث سريع"><Icon n="dash" size={20} /></button>
        <button className="bellbtn" onClick={() => go(bellTo)} title={bell ? `${bell} بانتظارك` : 'لا إجراءات معلّقة'} aria-label="الإشعارات"><Icon n="bell" size={20} />{bell > 0 && <span className="bdot">{bell}</span>}</button>
        <div className="uchip"><span className="uav">{initials}</span><span className="un"><b>{me.full_name}</b><small>{ROLE_META[me.role].title}</small></span></div></div>
      {me.is_super && me.role !== 'ejada' && <div className="vbanner"><Icon n="shield" size={16} />وضع العرض: تُشاهد المنصة الآن كـ <b>{ROLE_META[me.role].title}{me.role === 'dg' ? ' — ' + shortName(divisions.find((d) => d.id === me.division_id)?.name || '') : ''}</b></div>}
      <div className="spbar" aria-hidden="true" /><div className="content">{loaded ? <div className="page" key={cur[0] + year}><Boundary key={cur[0]}><S track={cur[0]} go={go} /></Boundary></div> : <div className="grid g4">{[0, 1, 2, 3].map((i) => <div key={i} className="skel" />)}</div>}
        <footer className="appfoot">وزارة الإسكان والتخطيط العمراني · فريق الإجادة المؤسسية · منصة حوافز الإجادة المؤسسية</footer></div>
    </div>
    <div className={`toast ${toast ? 'on' : ''}`}>{toast}</div>
  </div>
}

export default function App() {
  const [session, setSession] = useState(undefined); const [me, setMe] = useState(null); const [denied, setDenied] = useState(false)
  useEffect(() => {
    if (!configured) return
    sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s)); return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!session) { setMe(null); return }
    sb.rpc('me').then(({ data }) => { if (data && data.id) setMe(data); else setDenied(true) })
  }, [session])
  if (!configured) return <div className="login"><div className="card"><h2>المنصة غير مهيأة</h2><div className="muted">لم تُضبط مفاتيح Supabase (VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY).</div></div></div>
  if (session === undefined) return null
  if (!session) return <Landing />
  if (denied) return <div className="login"><div className="card"><h2>الحساب غير مسجل</h2><div className="muted">بريدك غير مضاف في قائمة المستخدمين. قدّم طلب انضمام ليعتمده فريق الإجادة.</div>
    <div style={{ display: 'flex', gap: 8 }}><button className="btn t" onClick={() => { sessionStorage.setItem('reqmode', '1'); setDenied(false); sb.auth.signOut() }}>تقديم طلب انضمام</button><button className="btn o" onClick={() => { setDenied(false); sb.auth.signOut() }}>خروج</button></div></div></div>
  if (!me) return null
  return <Provider me={me}><Shell /></Provider>
}
