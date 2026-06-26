import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import useCartStore from '../../store/cart'
import useDebounce from '../../hooks/useDebounce'

export default function Header() {
  const count = useCartStore((s) => s.items.reduce((a, i) => a + i.qty, 0))
  const [query, setQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const navigate = useNavigate()
  const debounced = useDebounce(query, 400)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    if (debounced.trim()) navigate(`/catalog?q=${encodeURIComponent(debounced.trim())}`)
  }

  return (
    <header className={`header${scrolled ? ' header--scrolled' : ''}`}>
      <div className="container header__inner">
        <Link to="/" className="logo">
          <span className="logo__icon">🛋</span>
          <span className="logo__text">МебельПро</span>
        </Link>

        <nav className={`nav${menuOpen ? ' nav--open' : ''}`}>
          <NavLink to="/" end onClick={() => setMenuOpen(false)}>Главная</NavLink>
          <NavLink to="/catalog" onClick={() => setMenuOpen(false)}>Каталог</NavLink>
          <NavLink to="/about" onClick={() => setMenuOpen(false)}>О компании</NavLink>
          <NavLink to="/delivery" onClick={() => setMenuOpen(false)}>Доставка</NavLink>
          <NavLink to="/contacts" onClick={() => setMenuOpen(false)}>Контакты</NavLink>
        </nav>

        <form className="header__search" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Поиск мебели..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" aria-label="Поиск">🔍</button>
        </form>

        <Link to="/cart" className="cart-btn">
          <span>🛒</span>
          {count > 0 && <span className="cart-btn__count">{count}</span>}
        </Link>

        <button className={`burger${menuOpen ? ' burger--open' : ''}`} onClick={() => setMenuOpen(!menuOpen)} aria-label="Меню">
          <span /><span /><span />
        </button>
      </div>
    </header>
  )
}
