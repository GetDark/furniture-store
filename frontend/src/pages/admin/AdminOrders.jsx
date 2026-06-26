import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminGetOrders, adminUpdateOrderStatus } from '../../api/products'

const STATUSES = ['new', 'in_progress', 'completed', 'cancelled']
const STATUS_LABELS = { new: 'Новая', in_progress: 'В работе', completed: 'Завершена', cancelled: 'Отменена' }
const STATUS_COLORS = { new: '#f97316', in_progress: '#3b82f6', completed: '#22c55e', cancelled: '#6b7280' }

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [filter, setFilter] = useState('')

  const load = () => adminGetOrders(filter || null).then(setOrders).catch(() => {})

  useEffect(() => { load() }, [filter])

  const handleStatus = async (id, status) => {
    await adminUpdateOrderStatus(id, status)
    setOrders((prev) => prev.map((o) => o.id === id ? { ...o, status } : o))
  }

  return (
    <div className="admin-page">
      <div className="admin-page__header">
        <h1>Заявки на расчёт</h1>
        <Link to="/admin/products" className="btn btn--outline">← Товары</Link>
      </div>

      <div className="admin-toolbar">
        <span>Фильтр:</span>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Все</option>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <span>{orders.length} заявок</span>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr><th>#</th><th>Клиент</th><th>Позиции</th><th>Дата</th><th>Статус</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{o.id}</td>
                <td>
                  <strong>{o.client_name}</strong><br />
                  <a href={`tel:${o.phone}`}>{o.phone}</a><br />
                  {o.email && <small>{o.email}</small>}
                  {o.message && <p className="text-muted" style={{ fontSize: '0.8rem', marginTop: 4 }}>{o.message}</p>}
                </td>
                <td>
                  {(o.items || []).map((item, i) => (
                    <div key={i}>{item.name} × {item.qty}</div>
                  ))}
                </td>
                <td><small>{new Date(o.created_at).toLocaleString('ru-RU')}</small></td>
                <td>
                  <select
                    value={o.status}
                    onChange={(e) => handleStatus(o.id, e.target.value)}
                    style={{ borderColor: STATUS_COLORS[o.status], color: STATUS_COLORS[o.status] }}
                  >
                    {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
