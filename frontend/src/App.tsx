import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import HomePage from './pages/HomePage'
import CategoryPage from './pages/CategoryPage'
import ContentPage from './pages/ContentPage'
import AdminLayout from './pages/admin/AdminLayout'
import AdminCategories from './pages/admin/AdminCategories'
import AdminPages from './pages/admin/AdminPages'
import AdminPageEditor from './pages/admin/AdminPageEditor'
import AdminData from './pages/admin/AdminData'
import LoginPage from './pages/admin/LoginPage'

function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <>{children}</> : <Navigate to="/admin/login" replace />
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<HomePage />} />
      <Route path="/:categorySlug" element={<CategoryPage />} />
      <Route path="/:categorySlug/:pageSlug" element={<ContentPage />} />

      {/* Auth */}
      <Route path="/admin/login" element={<LoginPage />} />

      {/* Protected admin routes */}
      <Route path="/admin" element={<RequireAuth><AdminLayout /></RequireAuth>}>
        <Route index element={<AdminCategories />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="categories/:categoryId/pages" element={<AdminPages />} />
        <Route path="pages/:pageId/edit" element={<AdminPageEditor />} />
          <Route path="data" element={<AdminData />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
