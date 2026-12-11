import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/layout/ProtectedRoute.jsx";
import AdminLayout from "./components/layout/AdminLayout.jsx";

import Login from "./pages/auth/Login.jsx";
import ForgotPassword from "./pages/auth/ForgotPassword.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import NotFound from "./pages/NotFound.jsx";

import CategoriesPage from "./pages/categories/CategoriesPage.jsx";
import BrandsPage from "./pages/brands/BrandsPage.jsx";

import ProductsListPage from "./pages/products/ProductsListPage.jsx";
import ProductFormPage from "./pages/products/ProductFormPage.jsx";

import ReviewsPage from "./pages/reviews/ReviewsPage.jsx";
import CuratedListsPage from "./pages/curated/CuratedListsPage.jsx";

import OrdersListPage from "./pages/orders/OrdersListPage.jsx";
import OrderDetailPage from "./pages/orders/OrderDetailPage.jsx";

import PaymentsPage from "./pages/payments/PaymentsPage.jsx";
import DeliveriesPage from "./pages/deliveries/DeliveriesPage.jsx";

import UsersListPage from "./pages/users/UsersListPage.jsx";
import UserDetailPage from "./pages/users/UserDetailPage.jsx";

import ContactMessagesPage from "./pages/contact/ContactMessagesPage.jsx";
import AppFeedbackPage from "./pages/feedback/AppFeedbackPage.jsx";
import NewsletterPage from "./pages/newsletter/NewsletterPage.jsx";
import ContentPage from "./pages/content/ContentPage.jsx";
import MediaLibraryPage from "./pages/media/MediaLibraryPage.jsx";
import SendEmailPage from "./pages/emails/SendEmailPage.jsx";
import DeveloperMessagesPage from "./pages/developer/DeveloperMessagesPage.jsx";
import InformAllPage from "./pages/announcements/InformAllPage.jsx";
import SettingsPage from "./pages/settings/SettingsPage.jsx";
import MyNotesPage from "./pages/notes/MyNotesPage.jsx";
import NotificationsPage from "./pages/notifications/NotificationsPage.jsx";
import AppControlPage from "./pages/appControl/AppControlPage.jsx";
import TicketsPage from "./pages/tickets/TicketsPage.jsx";
import AccountDeletionsPage from "./pages/users/AccountDeletionsPage.jsx";
import DeactivatedUsersPage from "./pages/users/DeactivatedUsersPage.jsx";
import PlatformUsagePage from "./pages/users/PlatformUsagePage.jsx";

import Scan from "./pages/auth/Scan.jsx";
import QrLogin from "./pages/auth/QrLogin.jsx";


export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route path="/login/qr" element={<QrLogin />} />
<Route path="/scan" element={<Scan />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />

        <Route path="orders" element={<OrdersListPage />} />
        <Route path="orders/:id" element={<OrderDetailPage />} />

        <Route path="payments" element={<PaymentsPage />} />
        <Route path="deliveries" element={<DeliveriesPage />} />

        <Route path="products" element={<ProductsListPage />} />
        <Route path="products/new" element={<ProductFormPage />} />
        <Route path="products/:id" element={<ProductFormPage />} />

        <Route path="categories" element={<CategoriesPage />} />
        <Route path="brands" element={<BrandsPage />} />
        <Route path="reviews" element={<ReviewsPage />} />
        <Route path="curated" element={<CuratedListsPage />} />

        <Route path="users" element={<UsersListPage />} />
        <Route path="users/deletions" element={<AccountDeletionsPage />} />
        <Route path="users/deactivated" element={<DeactivatedUsersPage />} />
        <Route path="users/usage" element={<PlatformUsagePage />} />
        <Route path="users/:id" element={<UserDetailPage />} />

        <Route path="contact-messages" element={<ContactMessagesPage />} />
        <Route path="app-feedback" element={<AppFeedbackPage />} />
        <Route path="newsletter" element={<NewsletterPage />} />
        <Route path="content" element={<ContentPage />} />
        <Route path="media" element={<MediaLibraryPage />} />
        <Route path="emails" element={<SendEmailPage />} />
        <Route path="developer-messages" element={<DeveloperMessagesPage />} />
        <Route path="inform-all" element={<InformAllPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="app-control" element={<AppControlPage />} />
        <Route path="tickets" element={<TicketsPage />} />

        <Route path="settings" element={<SettingsPage />} />
        <Route path="notes" element={<MyNotesPage />} />

        
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
