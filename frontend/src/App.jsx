import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Clients from "./pages/Clients";
import Templates from "./pages/Templates";
import Bills from "./pages/Bills";
import Invoices from "./pages/Invoices";
import Payment from "./pages/Payment";
import Report from "./pages/Report";
import Company from "./pages/Company";

export default function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="clients" element={<Clients />} />
            <Route path="templates" element={<Templates />} />
            <Route path="bills" element={<Bills />} />
            <Route path="invoices" element={<Invoices />} />
            <Route path="payments" element={<Payment />} />
            <Route path="reports" element={<Report />} />
            <Route path="company" element={<Company />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}