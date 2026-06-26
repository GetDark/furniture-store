import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { getProducts } from '../api/products'
import ProductCard from '../components/catalog/ProductCard'
import FilterSidebar from '../components/catalog/FilterSidebar'

const SORTS = [
  { value: 'newest', label: 'Новинки' },
  { value: 'price_asc', label: 'Цена: по возрастанию' },
  { value: 'price_desc', label: 'Цена: по убыванию' },
]

export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filterOpen, setFilterOpen] = useState(false)

  const page = parseInt(params.get('page') || '1', 10)
  const sort = params.get('sort') || 'newest'
  const q = params.get('q') || ''

  useEffect(() => {
    setLoading(true)
    const query = Object.fromEntries(params.entries())
    getProducts(query)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [params.toString()])

  const setPage = (p) => {
    const next = new URLSearchParams(params)
    next.set('page', p)
    setParams(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const setSort = (s) => {
    const next = new URLSearchParams(params)
    next.set('sort', s)
    next.delete('page')
    setParams(next)
  }

  return (
    <>
      <Helmet>
        <title>Каталог мебели — МебельПро</title>
        <meta name="description" content="Каталог мебели на заказ. Диваны, кресла, шкафы, кухни, кровати. Фильтры по категории, материалу, цвету и цене." />
      </Helmet>

      <div className="container catalog-layout">
        {/* Mobile filter toggle */}
        <div className="catalog-toolbar">
          <button className="btn btn--outline" onClick={() => setFilterOpen(true)}>⚙ Фильтры</button>
          <div className="catalog-sort">
            <span>Сортировка:</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          {data && <span className="catalog-count">{data.total} товаров</span>}
        </div>

        <div className="catalog-content">
          {/* Desktop sidebar */}
          <div className="catalog-sidebar-wrap catalog-sidebar-wrap--desktop">
            <FilterSidebar />
          </div>

          {/* Mobile sidebar overlay */}
          {filterOpen && (
            <div className="filter-overlay">
              <FilterSidebar onClose={() => setFilterOpen(false)} />
            </div>
          )}

          {/* Products */}
          <main className="catalog-main">
            {q && <p className="catalog-search-info">Результаты поиска: <strong>«{q}»</strong></p>}

            {loading && <div className="loading">Загрузка...</div>}

            {!loading && data?.items.length === 0 && (
              <div className="catalog-empty">
                <p>По вашему запросу ничего не найдено.</p>
                <Link to="/catalog" className="btn btn--outline">Сбросить фильтры</Link>
              </div>
            )}

            {!loading && data?.items.length > 0 && (
              <div className="products-grid">
                {data.items.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            )}

            {/* Pagination */}
            {data && data.pages > 1 && (
              <div className="pagination">
                {Array.from({ length: data.pages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    className={`pagination__btn${p === page ? ' pagination__btn--active' : ''}`}
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </>
  )
}
