import { Routes, Route, Outlet } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Destinations from "./pages/Destinations";
import Login from "./pages/Login";
import Register from "./pages/Register";
import DestinationDetail from "./pages/DestinationDetail";
import Itineraries from "./pages/Itineraries";
import ProtectedRoute from "./components/ProtectedRoute";
import TripForm from "./pages/TripForm";
import AdminImport from "./pages/AdminImport";

function PageContainer() {
  return (
    <main className="container">
      <Outlet />
    </main>
  );
}

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/destinations" element={<Destinations />} />
        <Route path="/destinations/:id" element={<DestinationDetail />} />
        <Route element={<PageContainer />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
        <Route
          path="/itineraries"
          element={<ProtectedRoute><Itineraries /></ProtectedRoute>}
        />
        <Route path="/itineraries/new" element={<ProtectedRoute><TripForm /></ProtectedRoute>} />
        <Route path="/itineraries/:id/edit" element={<ProtectedRoute><TripForm /></ProtectedRoute>} />
        <Route path="/admin/import" element={<ProtectedRoute adminOnly><AdminImport /></ProtectedRoute>} />
      </Routes>
    </>
  );
}