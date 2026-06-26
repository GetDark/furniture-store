import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import useCartStore from '../store/cart'
import { createOrder } from '../api/products'

function formatPhone(raw) {
  const digits = raw.replace(/\D/g, '')
  let d = digits
  if (d.startsWith('8')) d = '7' + d.slice(1)
  if (d.startsWith('7')) d = d.slice(1)
  let result = ''
  if (d.length > 0) result = '+7'
  if (d.length > 0) result += ' (' + d.slice(0, 3)
  if (d.length >= 3) result += ') ' + d.slice(3, 6)
  if (d.length >= 6) result += '-' + d.slice(6, 8)
  if (d.length >= 8) result += '-' + d.slice(8, 10)
  return result
}

export default function Cart() {
  const { items, removeItem, updateQty, clear } = useCartStore()
  const [form, setForm] = useState({ client_name: '', phone: '', email: '', message: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const handlePhoneChange = (e) => {
    const formatted = formatPhone(e.target.value)
    setForm((f) => ({ ...f, phone: formatted }))
    if (errors.phone) setErrors((er) => ({ ...er, phone: '' }))
  }

  const validate = () => {
    const e = {}
    if (!form.client_name.trim()) e.client_name = 'Введите имя'
    const digits = form.phone.replace(/\D/g, '')
    if (digits.length < 11) e.phone = 'Введите полный номер телефона'
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) {
      e.email = 'Введите корректный email'
    }
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) return setErrors(errs)
    setLoading(true)
    try {
      await createOrder({
        items: items.map(({ product_id, name, qty }) => ({ product_id, name, qty })),
        ...form,
      })
      clear()
      setSuccess(true)
    } catch {
      setErrors({ submit: 'Ошибка отправки. Попробуйте ещё раз.' })
    } finally {
      setLoading(false)
    }
  }

  if (success) return (
    <div className="container order-success">
      <Helmet><title>Заявка отправлена — МебельПро</title></Helmet>
      <div className="order-success__icon">✅</div>
      <h2>Заявка отправлена!</h2>
      <p>Наш менеджер свяжется с вами в течение 30 минут для уточнения деталей.</p>
      <Link to="/catalog" className="btn btn--primary">Продолжить покупки</Link>
    </div>
  )

  return (
    <>
      <Helmet><title>Корзина — МебельПро</title></Helmet>
      <div className="container cart-page">
        <h1>Корзина-заявка</h1>

        {items.length === 0 ? (
          <div className="cart-empty">
            <p>Корзина пуста</p>
            <Link to="/catalog" className="btn btn--primary">Перейти в каталог</Link>
          </div>
        ) : (
          <div className="cart-layout">
            {/* Items */}
            <div className="cart-items">
              {items.map((item) => (
                <div key={item.product_id} className="cart-item">
                  {item.image && <img src={item.image} alt={item.name} className="cart-item__img" />}
                  <div className="cart-item__info">
                    <Link to={`/catalog/${item.slug || ''}`} className="cart-item__name">{item.name}</Link>
                    {item.price && <span className="cart-item__price">от {item.price.toLocaleString('ru-RU')} ₽</span>}
                  </div>
                  <div className="cart-item__qty">
                    <button onClick={() => updateQty(item.product_id, item.qty - 1)}>−</button>
                    <span>{item.qty}</span>
                    <button onClick={() => updateQty(item.product_id, item.qty + 1)}>+</button>
                  </div>
                  <button className="cart-item__remove" onClick={() => removeItem(item.product_id)}>✕</button>
                </div>
              ))}
            </div>

            {/* Order form */}
            <div className="cart-form-wrap">
              <h2>Оформить заявку на расчёт</h2>
              <p className="cart-form-note">Оплата не требуется. Менеджер свяжется с вами для уточнения стоимости.</p>
              <form className="cart-form" onSubmit={handleSubmit} noValidate>
                <div className="form-field">
                  <label>Имя *</label>
                  <input type="text" value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} placeholder="Иван Иванов" />
                  {errors.client_name && <span className="form-error">{errors.client_name}</span>}
                </div>
                <div className="form-field">
                  <label>Телефон *</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={handlePhoneChange}
                    placeholder="+7 (900) 000-00-00"
                    maxLength={18}
                    inputMode="tel"
                  />
                  {errors.phone
                    ? <span className="form-error">{errors.phone}</span>
                    : <span className="form-hint">Формат: +7 (900) 000-00-00</span>
                  }
                </div>
                <div className="form-field">
                  <label>Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => { setForm({ ...form, email: e.target.value }); if (errors.email) setErrors((er) => ({ ...er, email: '' })) }}
                    placeholder="ivan@mail.ru"
                  />
                  {errors.email && <span className="form-error">{errors.email}</span>}
                </div>
                <div className="form-field">
                  <label>Комментарий</label>
                  <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Размеры, пожелания, дополнительная информация..." rows={4} />
                </div>
                {errors.submit && <div className="form-error">{errors.submit}</div>}
                <button className="btn btn--primary btn--lg" type="submit" disabled={loading}>
                  {loading ? 'Отправка...' : 'Отправить заявку'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
