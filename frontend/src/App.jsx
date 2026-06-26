import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import Header from './components/layout/Header'
import Footer from './components/layout/Footer'
import ChatWidget from './components/ChatWidget'
import Home from './pages/Home'
import Catalog from './pages/Catalog'
import ProductPage from './pages/ProductPage'
import About from './pages/About'
import Delivery from './pages/Delivery'
import Contacts from './pages/Contacts'
import Cart from './pages/Cart'
import AdminLogin from './pages/admin/AdminLogin'
import AdminProducts from './pages/admin/AdminProducts'
import AdminProductForm from './pages/admin/AdminProductForm'
import AdminOrders from './pages/admin/AdminOrders'
import AdminChat from './pages/admin/AdminChat'

function PublicLayout({ children }) {
  return (
    <>
      <Header />
      <main className="main-content">{children}</main>
      <Footer />
      <ChatWidget />
    </>
  )
}

export default function App() {
  return (
    <HelmetProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/products" element={<AdminProducts />} />
          <Route path="/admin/products/new" element={<AdminProductForm />} />
          <Route path="/admin/products/:id" element={<AdminProductForm />} />
          <Route path="/admin/orders" element={<AdminOrders />} />
          <Route path="/admin/chat" element={<AdminChat />} />

          <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
          <Route path="/catalog" element={<PublicLayout><Catalog /></PublicLayout>} />
          <Route path="/catalog/:slug" element={<PublicLayout><ProductPage /></PublicLayout>} />
          <Route path="/about" element={<PublicLayout><About /></PublicLayout>} />
          <Route path="/delivery" element={<PublicLayout><Delivery /></PublicLayout>} />
          <Route path="/contacts" element={<PublicLayout><Contacts /></PublicLayout>} />
          <Route path="/cart" element={<PublicLayout><Cart /></PublicLayout>} />
        </Routes>
      </BrowserRouter>
    </HelmetProvider>
  )
}
