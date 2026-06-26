import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { getProduct } from '../api/products'
import useCartStore from '../store/cart'

export default function ProductPage() {
  const { slug } = useParams()
  const [product, setProduct] = useState(null)
  const [activeImg, setActiveImg] = useState(0)
  const [loading, setLoading] = useState(true)
  const addItem = useCartStore((s) => s.addItem)
  const items = useCartStore((s) => s.items)

  useEffect(() => {
    setLoading(true)
    setActiveImg(0)
    getProduct(slug)
      .then(setProduct)
      .catch(() => setProduct(null))
      .finally(() => setLoading(false))
  }, [slug])

  if (loading) return <div className="container loading">Загрузка...</div>
  if (!product) return (
    <div className="container" style={{ padding: '60px 0', textAlign: 'center' }}>
      <h2>Товар не найден</h2>
      <Link to="/catalog" className="btn btn--outline" style={{ marginTop: 20 }}>В каталог</Link>
    </div>
  )

  const inCart = items.some((i) => i.product_id === product.id)
  const mainImg = product.images[activeImg]?.url
  const title = product.seo_title || product.name
  const desc = product.seo_description || product.description || ''

  return (
    <>
      <Helmet>
        <title>{title} — МебельПро</title>
        <meta name="description" content={desc.slice(0, 160)} />
        <link rel="canonical" href={`https://mebel.swiftstream.ru/catalog/${product.slug}`} />
      </Helmet>

      <div className="container product-page">
        <nav className="breadcrumb">
          <Link to="/">Главная</Link> / <Link to="/catalog">Каталог</Link> / <span>{product.name}</span>
        </nav>

        <div className="product-page__layout">
          {/* Gallery */}
          <div className="product-gallery">
            <div className="product-gallery__main">
              {mainImg
                ? <img src={mainImg} alt={product.name} />
                : <div className="product-gallery__placeholder">🛋</div>
              }
            </div>
            {product.images.length > 1 && (
              <div className="product-gallery__thumbs">
                {product.images.map((img, i) => (
                  <button
                    key={img.id}
                    className={`product-gallery__thumb${i === activeImg ? ' active' : ''}`}
                    onClick={() => setActiveImg(i)}
                  >
                    <img src={img.url} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="product-info">
            <h1>{product.name}</h1>
            <p className="product-info__price">
              {product.price ? `от ${product.price.toLocaleString('ru-RU')} ₽` : 'Цена по запросу'}
            </p>
            <span className={`product-info__stock${product.in_stock ? '' : ' product-info__stock--out'}`}>
              {product.in_stock ? '✓ В наличии' : '⚪ Под заказ'}
            </span>

            <div className="product-info__specs">
              {product.material && <div><span>Материал:</span> {product.material}</div>}
              {product.color && <div><span>Цвет:</span> {product.color}</div>}
            </div>

            {product.description && (
              <div className="product-info__desc">
                <h3>Описание</h3>
                <p>{product.description}</p>
              </div>
            )}

            <div className="product-info__actions">
              <button
                className={`btn btn--primary btn--lg${inCart ? ' btn--success' : ''}`}
                onClick={() => addItem({ ...product, main_image: product.images[0]?.url })}
              >
                {inCart ? '✓ Уже в корзине' : 'Добавить в корзину'}
              </button>
              <Link to="/cart" className="btn btn--outline btn--lg">Оформить заявку</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
