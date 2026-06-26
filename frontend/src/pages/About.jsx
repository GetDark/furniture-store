import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'

export default function About() {
  return (
    <>
      <Helmet>
        <title>О компании — МебельПро</title>
        <meta name="description" content="МебельПро — производитель мебели на заказ с 2010 года. Собственное производство, натуральные материалы, гарантия 2 года." />
      </Helmet>
      <div className="container page-content">
        <h1>О компании</h1>
        <div className="about-grid">
          <div className="about-text">
            <p>Компания <strong>МебельПро</strong> основана в 2010 году. За 14 лет мы изготовили более 2 000 проектов — от небольших прикроватных тумбочек до полного обустройства квартир и офисов.</p>
            <p>Наше производство площадью 1 500 м² оснащено современными станками с ЧПУ. Мы используем только сертифицированные материалы класса Е1 — безопасные для здоровья.</p>
            <h2>Наши принципы</h2>
            <ul>
              <li>Точное соблюдение сроков производства</li>
              <li>Контроль качества на каждом этапе</li>
              <li>Прозрачное ценообразование без скрытых платежей</li>
              <li>Поддержка клиента после покупки</li>
            </ul>
          </div>
          <div className="about-stats">
            <div className="about-stat"><strong>14</strong><span>лет на рынке</span></div>
            <div className="about-stat"><strong>2 000+</strong><span>проектов</span></div>
            <div className="about-stat"><strong>50+</strong><span>сотрудников</span></div>
            <div className="about-stat"><strong>2 года</strong><span>гарантия</span></div>
          </div>
        </div>
        <div style={{ marginTop: 40 }}>
          <Link to="/catalog" className="btn btn--primary btn--lg">Смотреть каталог</Link>
        </div>
      </div>
    </>
  )
}
