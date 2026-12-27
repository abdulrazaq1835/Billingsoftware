import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { admin, loading } = useAuth();


  if (loading) return <p className="p-6">Loading...</p>;


  if (!admin) return <Navigate to="/login" replace />;

  // Login hai to page dikhao
  return children;
}