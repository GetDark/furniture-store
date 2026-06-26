import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { adminGetProducts, adminDeleteProduct } from '../../api/products'

export default function AdminProducts() {
  const [data, setData] = useState(null)
  const [page, setPage] = useState(1)
  const navigate = useNavigate()

  const load = () => adminGetProducts({ page, limit: 20 }).then(setData).catch(() => navigate('/admin'))

  useEffect(() => { load() }, [page])

  const handleDelete = async (id, name) => {
    if (!confirm(`Удалить товар «${name}»?`)) return
    await adminDeleteProduct(id)
    load()
  }

  return (
    <div className="admin-page">
      <div className="admin-page__header">
        <h1>Товары</h1>
        <Link to="/admin/products/new" className="btn btn--primary">+ Добавить товар</Link>
      </div>

      {data && (
        <>
          <div className="admin-toolbar">
            <span>{data.total} товаров</span>
            <Link to="/admin/orders" className="btn btn--outline btn--sm">Заявки</Link>
            <Link to="/admin/chat" className="btn btn--outline btn--sm">💬 Чат</Link>
            <button className="btn btn--outline btn--sm" onClick={() => { localStorage.removeItem('admin_token'); navigate('/admin') }}>Выйти</button>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Фото</th><th>Название</th><th>Цена</th><th>В наличии</th><th>Действия</th></tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p.id}>
                    <td>
                      {p.main_image
                        ? <img src={p.main_image} alt={p.name} className="admin-table__img" />
                        : <span className="admin-table__no-img">🛋</span>
                      }
                    </td>
                    <td><Link to={`/admin/products/${p.id}`}>{p.name}</Link><br /><small className="text-muted">{p.slug}</small></td>
                    <td>{p.price ? `${p.price.toLocaleString('ru-RU')} ₽` : '—'}</td>
                    <td>{p.in_stock ? '✓' : '—'}</td>
                    <td>
                      <Link to={`/admin/products/${p.id}`} className="btn btn--sm btn--outline">Изменить</Link>
                      <button className="btn btn--sm btn--danger" onClick={() => handleDelete(p.id, p.name)}>Удалить</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.pages > 1 && (
            <div className="pagination" style={{ marginTop: 20 }}>
              {Array.from({ length: data.pages }, (_, i) => i + 1).map((p) => (
                <button key={p} className={`pagination__btn${p === page ? ' pagination__btn--active' : ''}`} onClick={() => setPage(p)}>{p}</button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
