import api from './client'

export const getProducts = (params) => api.get('/products', { params }).then((r) => r.data)
export const getProduct = (slug) => api.get(`/products/${slug}`).then((r) => r.data)
export const searchProducts = (q, page = 1) => api.get('/products/search', { params: { q, page } }).then((r) => r.data)
export const getCategories = () => api.get('/categories').then((r) => r.data)
export const createOrder = (data) => api.post('/orders', data).then((r) => r.data)

// Admin
export const adminLogin = (data) => api.post('/admin/login', data).then((r) => r.data)
export const adminGetProducts = (params) => api.get('/admin/products', { params }).then((r) => r.data)
export const adminGetProduct = (id) => api.get(`/admin/products/${id}`).then((r) => r.data)
export const adminCreateProduct = (data) => api.post('/admin/products', data).then((r) => r.data)
export const adminUpdateProduct = (id, data) => api.put(`/admin/products/${id}`, data).then((r) => r.data)
export const adminDeleteProduct = (id) => api.delete(`/admin/products/${id}`)
export const adminUpload = (file) => {
  const form = new FormData()
  form.append('file', file)
  return api.post('/admin/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data)
}
export const adminAddImage = (productId, url, isMain = false) =>
  api.post(`/admin/products/${productId}/images`, null, { params: { url, is_main: isMain } }).then((r) => r.data)
export const adminDeleteImage = (imageId) => api.delete(`/admin/images/${imageId}`)
export const adminGetOrders = (status) => api.get('/admin/orders', { params: status ? { status } : {} }).then((r) => r.data)
export const adminUpdateOrderStatus = (id, status) => api.patch(`/admin/orders/${id}/status`, null, { params: { status } }).then((r) => r.data)
