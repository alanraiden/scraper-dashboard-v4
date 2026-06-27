import { useState, useEffect, useRef } from 'react'
import { BookOpen, Mail, Lock, LogIn } from 'lucide-react'
import { saveCredentials, getCredentials, login, getMe } from '../lib/api.js'
import styles from './ConnectPanel.module.css'

async function googleAuthRequest(apiUrl, credential) {
  const res = await fetch(apiUrl.replace(/\/$/, '') + '/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ credential }),
  })
  const text = await res.text()
  let data
  try { data = JSON.parse(text) } catch { throw new Error('Non-JSON response from server') }
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
  return data
}

export default function ConnectPanel({ onConnected }) {
  const saved = getCredentials()
  const [apiUrl,  setApiUrl]  = useState(saved.apiUrl || '')
  const [error,   setError]   = useState('')
  const [loading, setLoading] = useState(false)
  const [clientId,setClientId]= useState('')
  const googleBtnRef = useRef(null)
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [emailErr, setEmailErr] = useState('')
  const [emailLoading, setEmailLoading] = useState(false)

  useEffect(() => {
    const id = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
    setClientId(id)
  }, [])

  useEffect(() => {
    if (!clientId || !apiUrl.trim()) return
    function init() {
      if (!window.google || !googleBtnRef.current) return
      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleGoogleCredential,
          ux_mode: 'popup',
        })
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'filled_black',
          size: 'large',
          shape: 'rectangular',
          width: 340,
          text: 'signin_with',
          logo_alignment: 'left',
        })
      } catch(e) { console.error('Google init error', e) }
    }
    if (window.google) { setTimeout(init, 80) }
    else {
      let n = 0
      const iv = setInterval(() => {
        n++
        if (window.google) { clearInterval(iv); setTimeout(init, 80) }
        if (n > 30) clearInterval(iv)
      }, 200)
      return () => clearInterval(iv)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, apiUrl])

  async function handleGoogleCredential(response) {
    if (!response?.credential) { setError('No credential received. Try again.'); return }
    if (!apiUrl.trim()) { setError('Enter your backend URL first.'); return }
    setLoading(true); setError('')
    try {
      const url = apiUrl.trim().replace(/\/$/, '')
      const data = await googleAuthRequest(url, response.credential)
      if (data.user?.role !== 'admin') throw new Error('This Google account is not an admin on this site.')
      saveCredentials(url, data.token)
      onConnected(data.user)
    } catch(e) { setError(e.message) }
    finally { setLoading(false) }
  }

  async function handleEmailLogin(e) {
    e.preventDefault()
    if (!apiUrl.trim()) { setEmailErr('Enter your backend URL first.'); return }
    if (!email.trim() || !password) { setEmailErr('Enter email and password.'); return }
    setEmailLoading(true); setEmailErr(''); setError('')
    try {
      const url  = apiUrl.trim().replace(/\/$/, '')
      // Temporarily save URL so login() request helper can use it
      saveCredentials(url, '')
      const data = await login(email.trim(), password)
      if (!data.token || !data.user) throw new Error('Invalid response from server')
      if (data.user.role !== 'admin') throw new Error('This account is not an admin on this site.')
      saveCredentials(url, data.token)
      onConnected(data.user)
    } catch(e) { setEmailErr(e.message) }
    finally { setEmailLoading(false) }
  }

  const ready = !!apiUrl.trim() && !!clientId

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.icon}><BookOpen size={26}/></div>
        <h2 className={styles.title}>NovaSphere Scraper</h2>
        <p className={styles.sub}>Sign in with the Google account you use on your website</p>

        <div className={styles.form}>
          <div className={styles.field}>
            <label>Backend URL</label>
            <input type="url" placeholder="https://your-backend.railway.app"
              value={apiUrl} onChange={e => { setApiUrl(e.target.value); setError('') }}/>
          </div>

          {!clientId && (
            <div className={styles.envWarn}>
              <strong>⚠ VITE_GOOGLE_CLIENT_ID not set</strong><br/>
              Create a <code>.env</code> file in the project root:<br/>
              <code>VITE_GOOGLE_CLIENT_ID=your_client_id_here</code>
            </div>
          )}

          {error && <div className={styles.error}>{error}</div>}

          <div className={styles.googleWrap}>
            {loading ? (
              <div className={styles.loadingRow}><span className={styles.spinner}/> Signing in…</div>
            ) : (
              <>
                <div ref={googleBtnRef} className={styles.googleBtn}
                  style={{ opacity: ready ? 1 : 0.4, pointerEvents: ready ? 'auto' : 'none' }}/>
                {!ready && <p className={styles.googleHint}>Enter your backend URL above to enable sign-in</p>}
              </>
            )}
          </div>
        </div>

        <div className={styles.divider}><span>or sign in with email</span></div>

        <form className={styles.emailForm} onSubmit={handleEmailLogin}>
          <div className={styles.field}>
            <label>Email</label>
            <div className={styles.inputWrap}>
              <Mail size={14} className={styles.inputIcon}/>
              <input type="email" placeholder="admin@example.com"
                value={email} onChange={e => { setEmail(e.target.value); setEmailErr('') }}
                disabled={emailLoading}/>
            </div>
          </div>
          <div className={styles.field}>
            <label>Password</label>
            <div className={styles.inputWrap}>
              <Lock size={14} className={styles.inputIcon}/>
              <input type="password" placeholder="••••••••"
                value={password} onChange={e => { setPassword(e.target.value); setEmailErr('') }}
                disabled={emailLoading}/>
            </div>
          </div>
          {emailErr && <div className={styles.error}>{emailErr}</div>}
          <button type="submit" className={styles.emailBtn} disabled={emailLoading || !apiUrl.trim()}>
            {emailLoading
              ? <><span className={styles.spinner}/> Signing in…</>
              : <><LogIn size={14}/> Sign In</>}
          </button>
        </form>

        <p className={styles.footer}>Must be an admin account on your website.</p>
      </div>
    </div>
  )
}
