import { StrictMode, Suspense, lazy, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import './ipad.css'
import App from './App.tsx'
import { getRole } from './lib/camera'
import { token } from './lib/api'
import { TokenGate } from './components/TokenGate'
import { registerSW } from 'virtual:pwa-register'

// iPadOS Safari bazen kendisini macOS olarak bildirir; dokunmatik nokta sayısı ile ayırt et.
const isIPadOS =
  /iPad/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
if (isIPadOS) document.documentElement.classList.add('ipados')

// Yeni service worker sayfayı devraldığında Jarvis meşgul değilse yenile.
const busy = () =>
  document.visibilityState === 'visible' &&
  !!document.querySelector('.state-speaking, .state-thinking, .state-listening, .video-panel, .camdev-live, .campanel, input:focus, textarea:focus')
let pending = false
const hadController = !!navigator.serviceWorker?.controller
navigator.serviceWorker?.addEventListener('controllerchange', () => { if (hadController) pending = true })
registerSW({ immediate: true, onRegisteredSW(_url, reg) { if (reg) setInterval(() => reg.update().catch(() => {}), 60_000) } })
setInterval(() => { if (pending && !busy()) { pending = false; location.reload() } }, 3000)

// Kamera rolündeki cihaz Jarvis arayüzü yerine kamera ekranını açar.
const CameraDevice = lazy(() => import('./camera/CameraDevice'))

function Root() {
  const [auth, setAuth] = useState<'?' | 'ok' | 'yok'>('?')
  useEffect(() => {
    fetch('/api/time', { headers: token ? { 'x-jarvis-token': token } : {} })
      .then(r => setAuth(r.status === 401 ? 'yok' : 'ok'))
      .catch(() => setAuth('ok'))
  }, [])
  if (auth === '?') return null
  if (auth === 'yok') return <TokenGate wrong={!!token} />
  return getRole() === 'kamera' ? <Suspense fallback={null}><CameraDevice /></Suspense> : <App />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
