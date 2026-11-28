import { useEffect, useRef, useState } from 'react'
const reduce = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

// عدّاد تصاعدي للأرقام
export function CountUp({ value, ms = 900 }) {
  const raw = String(value ?? '')
  const num = parseFloat(raw.replace(/,/g, ''))
  const ok = Number.isFinite(num)
  const dec = (raw.split('.')[1] || '').length
  const [v, setV] = useState(ok && !reduce() ? 0 : num)
  useEffect(() => {
    if (!ok || reduce()) { setV(num); return }
    let raf, t0
    const step = (t) => { t0 ??= t; const p = Math.min(1, (t - t0) / ms); setV(num * (1 - Math.pow(1 - p, 3))); if (p < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf)
  }, [num, ms, ok])
  if (!ok) return <>{raw}</>
  return <>{v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })}</>
}

// يظهر العنصر عند دخوله الشاشة
export function useInView() {
  const ref = useRef(null); const [on, setOn] = useState(false)
  useEffect(() => {
    if (reduce() || !('IntersectionObserver' in window)) { setOn(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.15 })
    ref.current && io.observe(ref.current); return () => io.disconnect()
  }, [])
  return [ref, on]
}

// انفجار احتفالي قصير (يُستعمل عند تسجيل التكريم أو الإحالة)
export function burst() {
  if (reduce() || typeof document === 'undefined') return
  const cols = ['#4ad6ed', '#43b987', '#aa7f67', '#d9a441', '#00827a']
  const box = document.createElement('div'); box.className = 'burst'
  for (let i = 0; i < 28; i++) {
    const p = document.createElement('i'); const a = (i / 28) * Math.PI * 2; const d = 90 + Math.random() * 110
    p.style.setProperty('--x', `${Math.cos(a) * d}px`); p.style.setProperty('--y', `${Math.sin(a) * d - 40}px`); p.style.setProperty('--r', `${Math.random() * 540 - 270}deg`)
    p.style.background = cols[i % cols.length]; box.appendChild(p)
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 1400)
}

// مؤثرات عامة: تموّج الأزرار، وميل البطاقات مع المؤشر، وتتبّع التمرير
export function useGlobalFx() {
  useEffect(() => {
    if (reduce()) return
    const click = (e) => {
      const b = e.target.closest?.('.btn'); if (!b) return
      const r = b.getBoundingClientRect(); const d = Math.max(r.width, r.height) * 1.6; const s = document.createElement('span'); s.className = 'ripple'
      s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`; b.appendChild(s); setTimeout(() => s.remove(), 650)
    }
    const hover = matchMedia('(hover: hover)').matches
    const move = (e) => {
      const c = e.target.closest?.('.card.lift'); if (!c) return
      const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5; const y = (e.clientY - r.top) / r.height - 0.5
      c.style.transform = `perspective(800px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg) translateY(-3px)`
    }
    const leave = (e) => { if (e.target.classList?.contains('lift')) e.target.style.transform = '' }
    const scroll = () => { const h = document.documentElement; document.documentElement.style.setProperty('--sp', `${Math.min(1, h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight))}`) }
    document.addEventListener('click', click)
    if (hover) { document.addEventListener('mousemove', move); document.addEventListener('mouseleave', leave, true) }
    window.addEventListener('scroll', scroll, { passive: true }); scroll()
    return () => { document.removeEventListener('click', click); document.removeEventListener('mousemove', move); document.removeEventListener('mouseleave', leave, true); window.removeEventListener('scroll', scroll) }
  }, [])
}

// ختم «تم» الاحتفالي عند اعتماد/إحالة/تكريم
export function stamp(text = 'تم') {
  if (reduce() || typeof document === 'undefined') return
  const el = document.createElement('div'); el.className = 'stamp'; el.textContent = text
  document.body.appendChild(el); setTimeout(() => el.remove(), 1300)
}
