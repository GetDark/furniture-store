import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <div className="logo">
            <span className="logo__icon">🛋</span>
            <span className="logo__text">МебельПро</span>
          </div>
          <p>Мебель на заказ. Производство с 2010 года.</p>
        </div>
        <div className="footer__col">
          <h4>Каталог</h4>
          <Link to="/catalog?category=sofas">Диваны</Link>
          <Link to="/catalog?category=armchairs">Кресла</Link>
          <Link to="/catalog?category=wardrobes">Шкафы</Link>
          <Link to="/catalog?category=kitchens">Кухни</Link>
          <Link to="/catalog?category=beds">Кровати</Link>
        </div>
        <div className="footer__col">
          <h4>Компания</h4>
          <Link to="/about">О компании</Link>
          <Link to="/delivery">Доставка и оплата</Link>
          <Link to="/contacts">Контакты</Link>
        </div>
        <div className="footer__col">
          <h4>Контакты</h4>
          <a href="tel:+79001234567">+7 (900) 123-45-67</a>
          <a href="mailto:info@mebelpro.ru">info@mebelpro.ru</a>
          <p>Пн–Пт: 9:00–18:00</p>
        </div>
      </div>
      <div className="footer__bottom">
        <div className="container">© {new Date().getFullYear()} МебельПро. Все права защищены.</div>
      </div>
    </footer>
  )
}
