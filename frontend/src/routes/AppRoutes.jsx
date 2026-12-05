import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '../layouts/AdminLayout';
import { CustomerLayout } from '../layouts/CustomerLayout';
import { ProtectedRoute } from './ProtectedRoute';

import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';

import HomePage from '../pages/customer/HomePage';
import MedicineListPage from '../pages/customer/MedicineListPage';
import MedicineDetailPage from '../pages/customer/MedicineDetailPage';
import CartPage from '../pages/customer/CartPage';
import CheckoutPage from '../pages/customer/CheckoutPage';
import PaymentResultPage from '../pages/customer/PaymentResultPage';
import OrderHistoryPage from '../pages/customer/OrderHistoryPage';
import OrderDetailPage from '../pages/customer/OrderDetailPage';
import PrescriptionUploadPage from '../pages/customer/PrescriptionUploadPage';
import ConsultationPage from '../pages/customer/ConsultationPage';
import PharmacyFinderPage from '../pages/customer/PharmacyFinderPage';
import ProfilePage from '../pages/customer/ProfilePage';

import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import CategoryManagePage from '../pages/admin/CategoryManagePage';
import MedicineManagePage from '../pages/admin/MedicineManagePage';
import InventoryPage from '../pages/admin/InventoryPage';
import OrderManagePage from '../pages/admin/OrderManagePage';
import PrescriptionReviewPage from '../pages/admin/PrescriptionReviewPage';
import PromotionPage from '../pages/admin/PromotionPage';
import PharmacyManagePage from '../pages/admin/PharmacyManagePage';
import ConsultationManagePage from '../pages/admin/ConsultationManagePage';
import CustomerManagePage from '../pages/admin/CustomerManagePage';
import RevenueReportPage from '../pages/admin/RevenueReportPage';
import AuditLogPage from '../pages/admin/AuditLogPage';

export function AppRoutes() {
  return (
    <Routes>
      {/* Trang công khai & Khách hàng */}
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/medicines" element={<MedicineListPage />} />
        <Route path="/medicines/:id" element={<MedicineDetailPage />} />
        <Route path="/pharmacies" element={<PharmacyFinderPage />} />
        <Route path="/consultation" element={<ConsultationPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/payment-result" element={<PaymentResultPage />} />
          <Route path="/orders" element={<OrderHistoryPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/orders/:id/prescription" element={<PrescriptionUploadPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* Cổng Quản trị viên */}
      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="categories" element={<CategoryManagePage />} />
          <Route path="medicines" element={<MedicineManagePage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="orders" element={<OrderManagePage />} />
          <Route path="prescriptions" element={<PrescriptionReviewPage />} />
          <Route path="promotions" element={<PromotionPage />} />
          <Route path="pharmacies" element={<PharmacyManagePage />} />
          <Route path="consultations" element={<ConsultationManagePage />} />
          <Route path="customers" element={<CustomerManagePage />} />
          <Route path="reports" element={<RevenueReportPage />} />
          <Route path="audit-logs" element={<AuditLogPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default AppRoutes;
