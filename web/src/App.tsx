import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout, ScrollToTop } from './components/layout/Layout';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { SettingsProvider } from './context/SettingsContext';
import { ToastProvider } from './context/ToastContext';
import { CartPage } from './pages/CartPage';
import { CatalogPage } from './pages/CatalogPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProductPage } from './pages/ProductPage';
import { RegisterPage } from './pages/RegisterPage';
import { ThankYouPage } from './pages/ThankYouPage';
import { AccountLayout } from './pages/account/AccountLayout';
import { AccountOverviewPage } from './pages/account/AccountOverviewPage';
import { AddressesPage } from './pages/account/AddressesPage';
import { OrderDetailPage } from './pages/account/OrderDetailPage';
import { OrdersPage } from './pages/account/OrdersPage';

export function App() {
  return (
    <ToastProvider>
      <SettingsProvider>
        <AuthProvider>
          <CartProvider>
            <BrowserRouter>
              <ScrollToTop />
              <Routes>
                <Route element={<Layout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/tienda" element={<CatalogPage />} />
                  <Route path="/producto/:slug" element={<ProductPage />} />
                  <Route path="/carrito" element={<CartPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/checkout/gracias/:orderId" element={<ThankYouPage />} />
                  <Route path="/cuenta" element={<AccountLayout />}>
                    <Route index element={<AccountOverviewPage />} />
                    <Route path="pedidos" element={<OrdersPage />} />
                    <Route path="pedidos/:orderId" element={<OrderDetailPage />} />
                    <Route path="direcciones" element={<AddressesPage />} />
                  </Route>
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/registro" element={<RegisterPage />} />
              </Routes>
            </BrowserRouter>
          </CartProvider>
        </AuthProvider>
      </SettingsProvider>
    </ToastProvider>
  );
}
