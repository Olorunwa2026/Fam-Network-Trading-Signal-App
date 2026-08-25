import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import SignalsPage from "./pages/SignalsPage";
import CreateSignalPage from "./pages/CreateSignalPage";
import SignalDetailPage from "./pages/SignalDetailPage";
import Layout from "./components/Layout";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }
  return user ? <>{children}</> : <Navigate to="/login" />;
}

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="signals" element={<SignalsPage />} />
          <Route path="signals/new" element={<CreateSignalPage />} />
          <Route path="signals/:id" element={<SignalDetailPage />} />
          <Route path="signals/:id/edit" element={<CreateSignalPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}

export default App;
