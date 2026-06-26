import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

export default function AdminChat() {
  const [sessions, setSessions] = useState([])
  const [online, setOnline] = useState(new Set())
  const [activeSession, setActiveSession] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [connected, setConnected] = useState(false)
  const wsRef = useRef(null)
  const bottomRef = useRef(null)

  useEffect(() => {
    const token = localStorage.getItem('admin_token')
    if (!token) return

    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws'
    const url = `${proto}://${window.location.host}/api/ws/admin/chat?token=${token}`

    const connect = () => {
      const ws = new WebSocket(url)
      wsRef.current = ws

      ws.onopen = () => setConnected(true)

      ws.onmessage = (e) => {
        const data = JSON.parse(e.data)

        if (data.type === 'sessions') {
          setSessions(data.sessions)
          setOnline(new Set(data.online))
        } else if (data.type === 'message') {
          // Update messages if viewing this session
          setMessages((prev) => {
            if (prev.length && prev[0].session_id === data.session_id) {
              return [...prev, data]
            }
            return prev
          })
          // Update sessions list unread count
          setSessions((prev) => prev.map((s) =>
            s.session_id === data.session_id && data.role === 'user'
              ? { ...s, unread: (s.unread || 0) + 1, last_at: data.created_at }
              : s
          ))
        } else if (data.type === 'user_online') {
          setOnline((prev) => new Set([...prev, data.session_id]))
          setSessions((prev) => {
            if (prev.find((s) => s.session_id === data.session_id)) return prev
            return [{ session_id: data.session_id, last_at: new Date().toISOString(), unread: 0 }, ...prev]
          })
        } else if (data.type === 'user_offline') {
          setOnline((prev) => { const n = new Set(prev); n.delete(data.session_id); return n })
        }
      }

      ws.onclose = () => {
        setConnected(false)
        setTimeout(connect, 3000)
      }

      ws.onerror = () => ws.close()
    }

    connect()
    return () => wsRef.current?.close()
  }, [])

  useEffect(() => {
    if (activeSession) {
      fetch(`/api/chat/messages/${activeSession}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` },
      }).then((r) => r.json()).then(setMessages).catch(() => {})
      // Mark as read
      fetch(`/api/chat/messages/${activeSession}/read`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` },
      }).catch(() => {})
      setSessions((prev) => prev.map((s) => s.session_id === activeSession ? { ...s, unread: 0 } : s))
    }
  }, [activeSession])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = () => {
    const t = text.trim()
    if (!t || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN || !activeSession) return
    wsRef.current.send(JSON.stringify({ text: t, session_id: activeSession }))
    setText('')
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const shortId = (id) => id?.slice(0, 8) + '...'

  return (
    <div className="admin-page">
      <div className="admin-page__header">
        <h1>Чат с клиентами</h1>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <span className={`chat-status ${connected ? 'chat-status--on' : ''}`} style={{ fontSize: '.85rem' }}>
            {connected ? '● Подключён' : '○ Подключение...'}
          </span>
          <Link to="/admin/products" className="btn btn--outline">← Товары</Link>
        </div>
      </div>

      <div className="admin-chat-layout">
        {/* Sessions list */}
        <div className="admin-chat-sessions">
          <div className="admin-chat-sessions__title">Диалоги ({sessions.length})</div>
          {sessions.length === 0 && (
            <div style={{ padding: '20px', color: 'var(--c-muted)', fontSize: '.85rem' }}>
              Пока нет обращений
            </div>
          )}
          {sessions.map((s) => (
            <button
              key={s.session_id}
              className={`admin-chat-session${activeSession === s.session_id ? ' active' : ''}`}
              onClick={() => setActiveSession(s.session_id)}
            >
              <div className="admin-chat-session__head">
                <span className="admin-chat-session__id">
                  {online.has(s.session_id) && <span className="dot-online" />}
                  Клиент {shortId(s.session_id)}
                </span>
                {s.unread > 0 && <span className="badge-unread">{s.unread}</span>}
              </div>
              <div className="admin-chat-session__time">
                {new Date(s.last_at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
              </div>
            </button>
          ))}
        </div>

        {/* Chat area */}
        <div className="admin-chat-area">
          {!activeSession ? (
            <div className="admin-chat-placeholder">
              Выберите диалог из списка слева
            </div>
          ) : (
            <>
              <div className="admin-chat-area__header">
                Клиент: {activeSession}
                {online.has(activeSession) && <span className="chat-status chat-status--on" style={{ marginLeft: 12 }}>Онлайн</span>}
              </div>
              <div className="chat-messages chat-messages--admin">
                {messages.map((m) => (
                  <div key={m.id} className={`chat-msg chat-msg--${m.role}`}>
                    <div className="chat-msg__bubble">{m.text}</div>
                    <div className="chat-msg__time">
                      {m.role === 'admin' ? 'Вы · ' : 'Клиент · '}
                      {new Date(m.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>
              <div className="chat-input chat-input--admin">
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder="Ответить клиенту... (Enter — отправить)"
                  rows={2}
                  maxLength={1000}
                />
                <button className="chat-send" onClick={send} disabled={!text.trim() || !connected}>
                  ➤
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
