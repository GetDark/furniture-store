import { useEffect, useState, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { adminGetProduct, adminCreateProduct, adminUpdateProduct, adminUpload, adminAddImage, adminDeleteImage, getCategories } from '../../api/products'

const DOMAIN = 'mebel.swiftstream.ru'
const EMPTY = { name: '', slug: '', category_id: '', description: '', material: '', color: '', price: '', in_stock: true, seo_title: '', seo_description: '' }

function slugify(str) {
  const map = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya' }
  return str.toLowerCase()
    .replace(/[а-яё]/gi, (c) => map[c] ?? c)
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

function SeoPreview({ title, description, slug }) {
  const displayTitle = title || 'Заголовок страницы'
  const displayDesc = description || 'Описание страницы в поисковой выдаче Google...'
  const displayUrl = `https://${DOMAIN}/catalog/${slug || 'url-stranicy'}`
  return (
    <div className="seo-preview">
      <div className="seo-preview__label">Так будет выглядеть в Google:</div>
      <div className="seo-preview__url">{displayUrl}</div>
      <div className="seo-preview__title">{displayTitle.slice(0, 60)}</div>
      <div className="seo-preview__desc">{displayDesc.slice(0, 160)}</div>
    </div>
  )
}

export default function AdminProductForm() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [images, setImages] = useState([])
  const [stagedFiles, setStagedFiles] = useState([]) // файлы для нового товара
  const [categories, setCategories] = useState([])
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {})
    if (isEdit) {
      adminGetProduct(id).then((p) => {
        setForm({ name: p.name, slug: p.slug, category_id: p.category_id || '', description: p.description || '', material: p.material || '', color: p.color || '', price: p.price || '', in_stock: p.in_stock, seo_title: p.seo_title || '', seo_description: p.seo_description || '' })
        setImages(p.images || [])
      }).catch(() => navigate('/admin/products'))
    }
  }, [id])

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const handleNameChange = (v) => {
    setForm((f) => ({ ...f, name: v, slug: !isEdit ? slugify(v) : f.slug }))
  }

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Введите название'
    if (!form.slug.trim()) e.slug = 'Введите адрес'
    if (form.slug && !/^[a-z0-9-]+$/.test(form.slug)) e.slug = 'Только латиница, цифры и дефис'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) return setErrors(errs)
    setLoading(true)
    try {
      const payload = { ...form, category_id: form.category_id || null, price: form.price ? parseInt(form.price) : null }
      let productId = id
      if (isEdit) {
        await adminUpdateProduct(id, payload)
      } else {
        const created = await adminCreateProduct(payload)
        productId = created.id
        // загружаем отложенные фото
        for (let i = 0; i < stagedFiles.length; i++) {
          const { url } = await adminUpload(stagedFiles[i])
          await adminAddImage(productId, url, i === 0)
        }
      }
      navigate('/admin/products')
    } catch (err) {
      setErrors({ submit: err.response?.data?.detail || 'Ошибка сохранения' })
    } finally {
      setLoading(false)
    }
  }

  // Для существующего товара — сразу загружаем
  const handleUploadExisting = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    try {
      const { url } = await adminUpload(file)
      const updated = await adminAddImage(id, url, images.length === 0)
      setImages(updated.images)
    } catch { } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  // Для нового товара — откладываем в state
  const handleStageFile = (e) => {
    const files = Array.from(e.target.files)
    setStagedFiles((prev) => [...prev, ...files])
    e.target.value = ''
  }

  const removeStagedFile = (i) => setStagedFiles((prev) => prev.filter((_, idx) => idx !== i))

  const handleDeleteImg = async (imgId) => {
    if (!confirm('Удалить изображение?')) return
    await adminDeleteImage(imgId)
    setImages((prev) => prev.filter((i) => i.id !== imgId))
  }

  const seoTitle = form.seo_title || form.name
  const seoDesc = form.seo_description || form.description

  return (
    <div className="admin-page">
      <div className="admin-page__header">
        <h1>{isEdit ? 'Редактировать товар' : 'Новый товар'}</h1>
        <button className="btn btn--outline" onClick={() => navigate('/admin/products')}>← Назад</button>
      </div>

      <div className="admin-form-layout">
        <form className="admin-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label>Название *</label>
            <input type="text" value={form.name} onChange={(e) => handleNameChange(e.target.value)} autoFocus />
            {errors.name && <span className="form-error">{errors.name}</span>}
          </div>

          <div className="form-field">
            <label>Адрес страницы (URL) *</label>
            <div className="slug-input-wrap">
              <span className="slug-input-prefix">/{DOMAIN}/catalog/</span>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="nazvanie-tovara"
              />
              <button type="button" className="btn btn--sm btn--outline slug-regen"
                onClick={() => set('slug', slugify(form.name))} title="Сгенерировать из названия">
                ↺
              </button>
            </div>
            {errors.slug
              ? <span className="form-error">{errors.slug}</span>
              : <span className="form-hint">Латиница, цифры и дефис. Генерируется автоматически из названия.</span>
            }
          </div>

          <div className="form-row">
            <div className="form-field">
              <label>Категория</label>
              <select value={form.category_id} onChange={(e) => set('category_id', e.target.value)}>
                <option value="">— Не выбрана —</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-field">
              <label>Цена «от», ₽</label>
              <input type="number" value={form.price} onChange={(e) => set('price', e.target.value)} min={0} placeholder="Например: 25000" />
              <span className="form-hint">Минимальная стоимость изделия</span>
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label>Материал</label>
              <input type="text" value={form.material} onChange={(e) => set('material', e.target.value)} placeholder="Ткань, ЛДСП, Дерево..." />
            </div>
            <div className="form-field">
              <label>Цвет</label>
              <input type="text" value={form.color} onChange={(e) => set('color', e.target.value)} placeholder="Белый, Серый..." />
            </div>
          </div>

          <div className="form-field">
            <label>Описание</label>
            <textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={4} placeholder="Подробное описание товара, характеристики, особенности..." />
          </div>

          <div className="form-field">
            <label className="checkbox-label">
              <input type="checkbox" checked={form.in_stock} onChange={(e) => set('in_stock', e.target.checked)} />
              Есть в наличии (иначе — «Под заказ»)
            </label>
          </div>

          {/* Фото при создании нового товара */}
          {!isEdit && (
            <div className="admin-images">
              <h3>Фотографии</h3>
              <p style={{ fontSize: '.85rem', color: 'var(--c-muted)', marginBottom: 12 }}>
                Первое фото станет главным на карточке товара
              </p>
              {stagedFiles.length > 0 && (
                <div className="admin-images__grid" style={{ marginBottom: 12 }}>
                  {stagedFiles.map((f, i) => (
                    <div key={i} className="admin-images__item">
                      <img src={URL.createObjectURL(f)} alt="" />
                      {i === 0 && <span className="admin-images__main">Главное</span>}
                      <button type="button" onClick={() => removeStagedFile(i)}>✕</button>
                    </div>
                  ))}
                </div>
              )}
              <label className="btn btn--outline" style={{ cursor: 'pointer' }}>
                + Добавить фото
                <input ref={fileInputRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleStageFile} />
              </label>
            </div>
          )}

          <details className="form-seo" open={!!(form.seo_title || form.seo_description)}>
            <summary>
              SEO — заголовок и описание для поисковиков
              <span className="form-seo__hint"> (необязательно)</span>
            </summary>
            <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-field">
                <label>
                  SEO-заголовок
                  <span className="form-hint" style={{ marginLeft: 8 }}>
                    {(form.seo_title || '').length}/60 символов
                  </span>
                </label>
                <input
                  type="text"
                  value={form.seo_title}
                  onChange={(e) => set('seo_title', e.target.value)}
                  maxLength={60}
                  placeholder={form.name || 'Диван Классик — купить на заказ'}
                />
                <span className="form-hint">Если не заполнено, используется название товара</span>
              </div>
              <div className="form-field">
                <label>
                  SEO-описание
                  <span className="form-hint" style={{ marginLeft: 8 }}>
                    {(form.seo_description || '').length}/160 символов
                  </span>
                </label>
                <textarea
                  value={form.seo_description}
                  onChange={(e) => set('seo_description', e.target.value)}
                  rows={3}
                  maxLength={160}
                  placeholder="Купить диван Классик на заказ в МебельПро. Бесплатная доставка..."
                />
                <span className="form-hint">Если не заполнено, используется начало описания товара</span>
              </div>
              <SeoPreview title={seoTitle} description={seoDesc} slug={form.slug} />
            </div>
          </details>

          {errors.submit && <div className="form-error">{errors.submit}</div>}
          <button className="btn btn--primary btn--lg" type="submit" disabled={loading}>
            {loading ? 'Сохранение...' : isEdit ? 'Сохранить изменения' : 'Создать товар'}
          </button>
        </form>

        {/* Фото для существующего товара */}
        {isEdit && (
          <div className="admin-images">
            <h3>Фотографии</h3>
            <p style={{ fontSize: '.85rem', color: 'var(--c-muted)', marginBottom: 12 }}>
              Первое фото (с меткой «Главное») отображается в каталоге
            </p>
            <div className="admin-images__grid">
              {images.map((img) => (
                <div key={img.id} className="admin-images__item">
                  <img src={img.url} alt="" />
                  {img.is_main && <span className="admin-images__main">Главное</span>}
                  <button type="button" onClick={() => handleDeleteImg(img.id)}>✕</button>
                </div>
              ))}
            </div>
            <label className="btn btn--outline" style={{ cursor: 'pointer', marginTop: 12 }}>
              {uploading ? 'Загрузка...' : '+ Добавить фото'}
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleUploadExisting} disabled={uploading} />
            </label>
          </div>
        )}
      </div>
    </div>
  )
}
