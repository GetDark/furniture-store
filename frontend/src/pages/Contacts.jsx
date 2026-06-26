import { Helmet } from 'react-helmet-async'

export default function Contacts() {
  return (
    <>
      <Helmet>
        <title>Контакты — МебельПро</title>
        <meta name="description" content="Контакты компании МебельПро. Адрес, телефон, режим работы." />
      </Helmet>
      <div className="container page-content">
        <h1>Контакты</h1>
        <div className="contacts-grid">
          <div className="contacts-info">
            <div className="contact-item"><span>📍</span><div><strong>Адрес</strong><p>г. Москва, ул. Производственная, 12, стр. 3</p></div></div>
            <div className="contact-item"><span>📞</span><div><strong>Телефон</strong><p><a href="tel:+79001234567">+7 (900) 123-45-67</a></p></div></div>
            <div className="contact-item"><span>✉️</span><div><strong>Email</strong><p><a href="mailto:info@mebelpro.ru">info@mebelpro.ru</a></p></div></div>
            <div className="contact-item"><span>🕐</span><div><strong>Режим работы</strong><p>Пн–Пт: 9:00–18:00<br />Сб: 10:00–15:00</p></div></div>
          </div>
          <div className="contacts-map">
            <iframe
              src="https://yandex.ru/map-widget/v1/?ll=37.617&z=12"
              width="100%" height="400" style={{ border: 0, borderRadius: 12 }}
              allowFullScreen title="Карта"
            />
          </div>
        </div>
      </div>
    </>
  )
}
