import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { HelmetProvider, Helmet } from 'react-helmet-async'
import { getProducts, getCategories } from '../api/products'
import ProductCard from '../components/catalog/ProductCard'

export default function Home() {
  const [featured, setFeatured] = useState([])
  const [categories, setCategories] = useState([])

  useEffect(() => {
    getProducts({ limit: 4, sort: 'newest' }).then((d) => setFeatured(d.items)).catch(() => {})
    getCategories().then(setCategories).catch(() => {})
  }, [])

  return (
    <>
      <Helmet>
        <title>МебельПро — Мебель на заказ</title>
        <meta name="description" content="Производим мебель на заказ с 2010 года. Диваны, кухни, шкафы, кровати. Бесплатный замер и доставка по городу." />
      </Helmet>

      {/* Hero */}
      <section className="hero">
        <div className="hero__bg" />
        <div className="hero__overlay" />
        <div className="container hero__inner">
          <div className="hero__content">
            <h1>Мебель на заказ<br />по вашим размерам</h1>
            <div className="hero__divider" />
            <p>Производим с 2010 года. Бесплатный замер, доставка и сборка по городу. Гарантия 2 года.</p>
            <div className="hero__btns">
              <Link to="/catalog" className="btn btn--primary btn--lg">Смотреть каталог</Link>
              <Link to="/contacts" className="btn btn--outline-light btn--lg">Заказать расчёт</Link>
            </div>
          </div>
          <div className="hero__stats-bar">
            <div className="hero__stat"><strong>14</strong><span>лет на рынке</span></div>
            <div className="hero__stat"><strong>2 000+</strong><span>проектов</span></div>
            <div className="hero__stat"><strong>2 года</strong><span>гарантия</span></div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="section">
        <div className="container">
          <h2 className="section__title">Категории</h2>
          <div className="categories-grid">
            {categories.map((c) => (
              <Link key={c.slug} to={`/catalog?category=${c.slug}`} className="category-card">
                <span className="category-card__name">{c.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured products */}
      <section className="section section--gray">
        <div className="container">
          <div className="section__head">
            <h2 className="section__title">Новинки</h2>
            <Link to="/catalog" className="section__link">Весь каталог →</Link>
          </div>
          <div className="products-grid">
            {featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      {/* Why us */}
      <section className="section">
        <div className="container">
          <h2 className="section__title">Почему выбирают нас</h2>
          <div className="features-grid">
            {[
              { icon: '📐', title: 'Точные замеры', text: 'Наш специалист приедет и снимет все необходимые размеры бесплатно.' },
              { icon: '🪵', title: 'Натуральные материалы', text: 'Используем только сертифицированные материалы от проверенных поставщиков.' },
              { icon: '🚚', title: 'Доставка и сборка', text: 'Привезём и соберём мебель силами нашей команды. Никаких доплат.' },
              { icon: '🛡', title: 'Гарантия 2 года', text: 'На все изделия собственного производства распространяется гарантия 2 года.' },
            ].map((f) => (
              <div key={f.title} className="feature-card">
                <span className="feature-card__icon">{f.icon}</span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div className="container cta-section__inner">
          <div>
            <h2>Остались вопросы?</h2>
            <p>Оставьте заявку — перезвоним в течение 30 минут и ответим на все вопросы.</p>
          </div>
          <Link to="/contacts" className="btn btn--white btn--lg">Оставить заявку</Link>
        </div>
      </section>
    </>
  )
}
