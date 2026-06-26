import { Link } from 'react-router-dom'
import useCartStore from '../../store/cart'

export default function ProductCard({ product }) {
  const addItem = useCartStore((s) => s.addItem)
  const items = useCartStore((s) => s.items)
  const inCart = items.some((i) => i.product_id === product.id)

  return (
    <div className="product-card">
      <Link to={`/catalog/${product.slug}`} className="product-card__img-wrap">
        {product.main_image
          ? <img src={product.main_image} alt={product.name} loading="lazy" />
          : <div className="product-card__no-img">🛋</div>
        }
        {!product.in_stock && <span className="product-card__badge product-card__badge--out">Под заказ</span>}
      </Link>
      <div className="product-card__body">
        <Link to={`/catalog/${product.slug}`} className="product-card__name">{product.name}</Link>
        {product.material && <span className="product-card__meta">{product.material}{product.color ? ` · ${product.color}` : ''}</span>}
        <div className="product-card__footer">
          <span className="product-card__price">
            {product.price ? `от ${product.price.toLocaleString('ru-RU')} ₽` : 'Цена по запросу'}
          </span>
          <button
            className={`btn btn--sm${inCart ? ' btn--success' : ' btn--primary'}`}
            onClick={() => addItem(product)}
          >
            {inCart ? '✓ В корзине' : 'В корзину'}
          </button>
        </div>
      </div>
    </div>
  )
}
