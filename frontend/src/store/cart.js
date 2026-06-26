import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],

      addItem(product) {
        const items = get().items
        const existing = items.find((i) => i.product_id === product.id)
        if (existing) {
          set({ items: items.map((i) => i.product_id === product.id ? { ...i, qty: i.qty + 1 } : i) })
        } else {
          set({ items: [...items, { product_id: product.id, name: product.name, qty: 1, price: product.price, image: product.main_image }] })
        }
      },

      removeItem(productId) {
        set({ items: get().items.filter((i) => i.product_id !== productId) })
      },

      updateQty(productId, qty) {
        if (qty < 1) return get().removeItem(productId)
        set({ items: get().items.map((i) => i.product_id === productId ? { ...i, qty } : i) })
      },

      clear() {
        set({ items: [] })
      },

      get count() {
        return get().items.reduce((s, i) => s + i.qty, 0)
      },
    }),
    { name: 'furniture-cart' }
  )
)

export default useCartStore
