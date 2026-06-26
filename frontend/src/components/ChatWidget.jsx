import { useEffect, useRef, useState } from 'react'

function getSessionId() {
  let id = localStorage.getItem('chat_session_id')
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem('chat_session_id', id)
  }
  return id
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [connected, setConnected] = useState(false)
  const [unread, setUnread] = useState(0)
  const wsRef = useRef(null)
  const bottomRef = useRef(null)
  const sessionId = useRef(getSessionId())

  useEffect(() => {
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws'
    const url = `${proto}://${window.location.host}/api/ws/chat/${sessionId.current}`

    const connect = () => {
      const ws = new WebSocket(url)
      wsRef.current = ws

      ws.onopen = () => setConnected(true)

      ws.onmessage = (e) => {
        const data = JSON.parse(e.data)
        if (data.type === 'history') {
          setMessages(data.messages)
        } else if (data.type === 'message') {
          setMessages((prev) => [...prev, data])
          if (!open && data.role === 'admin') {
            setUnread((n) => n + 1)
          }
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
    if (open) {
      setUnread(0)
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [open, messages])

  const send = () => {
    const t = text.trim()
    if (!t || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return
    wsRef.current.send(JSON.stringify({ text: t }))
    setText('')
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  return (
    <div className="chat-widget">
      {open && (
        <div className="chat-window">
          <div className="chat-window__header">
            <div className="chat-window__title">
              <span>💬 Онлайн-чат</span>
              <span className={`chat-status ${connected ? 'chat-status--on' : ''}`}>
                {connected ? 'Онлайн' : 'Подключение...'}
              </span>
            </div>
            <button className="chat-window__close" onClick={() => setOpen(false)}>✕</button>
          </div>

          <div className="chat-messages">
            {messages.length === 0 && (
              <div className="chat-empty">
                Здравствуйте! Задайте любой вопрос о нашей мебели — мы ответим в течение нескольких минут.
              </div>
            )}
            {messages.map((m) => (
              <div key={m.id} className={`chat-msg chat-msg--${m.role}`}>
                <div className="chat-msg__bubble">{m.text}</div>
                <div className="chat-msg__time">
                  {m.role === 'admin' ? 'Менеджер · ' : ''}
                  {new Date(m.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="chat-input">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Написать сообщение... (Enter — отправить)"
              rows={2}
              maxLength={1000}
            />
            <button className="chat-send" onClick={send} disabled={!text.trim() || !connected}>
              ➤
            </button>
          </div>
        </div>
      )}

      <button className="chat-fab" onClick={() => setOpen((o) => !o)} aria-label="Открыть чат">
        {open ? '✕' : '💬'}
        {!open && unread > 0 && <span className="chat-fab__badge">{unread}</span>}
      </button>
    </div>
  )
}
