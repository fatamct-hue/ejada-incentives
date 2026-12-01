import { createRoot } from 'react-dom/client'
import './styles.css'

// وضع الإغلاق: يُبنى بـ VITE_CLOSED=1 فلا يدخل كود المنصة ولا عناوين الخادم في الحزمة إطلاقاً.
const root = createRoot(document.getElementById('root'))
if (import.meta.env.VITE_CLOSED === '1') import('./Closed.jsx').then((m) => root.render(<m.default />))
else import('./App.jsx').then((m) => root.render(<m.default />))
