import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { setStorageScope } from './storage.js'

const AuthContext = createContext(null)

// Who was last signed in here, so an installed app can open without a connection.
const LAST = 'stxck:user'
const remember = (user) => {
  try {
    if (user) localStorage.setItem(LAST, JSON.stringify(user))
    else localStorage.removeItem(LAST)
  } catch {
    /* storage unavailable */
  }
}
const remembered = () => {
  try {
    return JSON.parse(localStorage.getItem(LAST))
  } catch {
    return null
  }
}

async function call(path, method = 'GET', body) {
  const res = await fetch(`/api/auth${path}`, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    // Offline or server down. Forms read err.fields, so it must exist here too.
    throw Object.assign(new Error("Can't reach the server. Check your connection."), { status: 0, fields: {} })
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Try again.'), { status: res.status, fields: data.fields || {} })
  return data
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined) // undefined = loading, null = signed out

  const apply = useCallback((u) => {
    if (u) setStorageScope(u.id)
    remember(u)
    setUser(u)
    return u
  }, [])

  useEffect(() => {
    call('/me')
      .then((d) => apply(d.user))
      .catch((err) => {
        // No answer, a busy server or a rate limit is not the same as signed out.
        const last = err.status === 0 || err.status === 429 || err.status >= 500 || !navigator.onLine ? remembered() : null
        if (last) setStorageScope(last.id)
        setUser(last)
      })
    // Any API call that finds the session gone signs the UI out.
    const onExpired = () => {
      try {
        sessionStorage.setItem('stxck:expired', '1')
      } catch {
        /* storage unavailable */
      }
      apply(null)
    }
    window.addEventListener('nerve:unauthorized', onExpired)
    return () => window.removeEventListener('nerve:unauthorized', onExpired)
  }, [apply])

  const value = useMemo(
    () => ({
      user,
      loading: user === undefined,
      signup: (body) => call('/signup', 'POST', body).then((d) => apply(d.user)),
      login: (body) => call('/login', 'POST', body).then((d) => apply(d.user)),
      logout: () => call('/logout', 'POST', {}).finally(() => apply(null)),
      forgot: (email) => call('/forgot', 'POST', { email }),
      reset: (token, password) => call('/reset', 'POST', { token, password }).then((d) => apply(d.user)),
      update: (patch) => call('/me', 'PATCH', patch).then((d) => apply(d.user)),
      changePassword: (current, next) => call('/password', 'POST', { current, next }),
      deleteAccount: (password) => call('/me', 'DELETE', { password }).then(() => apply(null)),
    }),
    [user, apply],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export const useAuth = () => useContext(AuthContext)
