import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getCategories } from '../../api/products'

const MATERIALS = ['Ткань', 'Экокожа', 'ЛДСП', 'МДФ', 'Дерево', 'Металл']
const COLORS = ['Белый', 'Чёрный', 'Серый', 'Бежевый', 'Коричневый', 'Натуральный', 'Кремовый']

export default function FilterSidebar({ onClose }) {
  const [params, setParams] = useSearchParams()
  const [categories, setCategories] = useState([])

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {})
  }, [])

  const set = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setParams(next)
  }

  const reset = () => {
    setParams({})
  }

  return (
    <aside className="filter-sidebar">
      <div className="filter-sidebar__header">
        <h3>Фильтры</h3>
        <button className="filter-sidebar__reset" onClick={reset}>Сбросить</button>
        {onClose && <button className="filter-sidebar__close" onClick={onClose}>✕</button>}
      </div>

      <div className="filter-group">
        <h4>Категория</h4>
        <label className={!params.get('category') ? 'active' : ''}>
          <input type="radio" name="cat" checked={!params.get('category')} onChange={() => set('category', '')} />
          Все категории
        </label>
        {categories.map((c) => (
          <label key={c.slug} className={params.get('category') === c.slug ? 'active' : ''}>
            <input type="radio" name="cat" checked={params.get('category') === c.slug} onChange={() => set('category', c.slug)} />
            {c.name}
          </label>
        ))}
      </div>

      <div className="filter-group">
        <h4>Материал</h4>
        {MATERIALS.map((m) => (
          <label key={m} className={params.get('material') === m ? 'active' : ''}>
            <input type="radio" name="mat" checked={params.get('material') === m} onChange={() => set('material', m)} />
            {m}
          </label>
        ))}
      </div>

      <div className="filter-group">
        <h4>Цвет</h4>
        {COLORS.map((c) => (
          <label key={c} className={params.get('color') === c ? 'active' : ''}>
            <input type="radio" name="color" checked={params.get('color') === c} onChange={() => set('color', c)} />
            {c}
          </label>
        ))}
      </div>

      <div className="filter-group">
        <h4>Цена, ₽</h4>
        <div className="filter-range">
          <input type="number" placeholder="От" value={params.get('price_min') || ''} onChange={(e) => set('price_min', e.target.value)} min={0} />
          <span>—</span>
          <input type="number" placeholder="До" value={params.get('price_max') || ''} onChange={(e) => set('price_max', e.target.value)} min={0} />
        </div>
      </div>

      <div className="filter-group">
        <label className="filter-checkbox">
          <input type="checkbox" checked={params.get('in_stock') === 'true'} onChange={(e) => set('in_stock', e.target.checked ? 'true' : '')} />
          Только в наличии
        </label>
      </div>
    </aside>
  )
}
