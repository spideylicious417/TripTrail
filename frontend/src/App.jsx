import { Routes, Route, Outlet } from "react-router-dom";
import Navbar from "./components/Navbar";
import AdminLayout from "./components/AdminLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Destinations from "./pages/Destinations";
import DestinationDetail from "./pages/DestinationDetail";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Itineraries from "./pages/Itineraries";
import TripForm from "./pages/TripForm";
import AdminImport from "./pages/AdminImport";
import Dashboard from "./pages/admin/Dashboard";
import ManageDestinations from "./pages/admin/ManageDestinations";
import DestinationForm from "./pages/admin/DestinationForm";
import ManageUsers from "./pages/admin/ManageUsers";
import ManageItineraries from "./pages/admin/ManageItineraries";
import Reviews from "./pages/admin/Reviews";
import Reports from "./pages/admin/Reports";
import Settings from "./pages/admin/Settings";
import Favorites from "./pages/Favorites";

function PublicLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
    </>
  );
}

function PageContainer() {
  return (
    <main className="container">
      <Outlet />
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/destinations" element={<Destinations />} />
        <Route path="/destinations/:id" element={<DestinationDetail />} />
        <Route path="/itineraries" element={<ProtectedRoute><Itineraries /></ProtectedRoute>} />
        <Route path="/favorites" element={<ProtectedRoute><Favorites /></ProtectedRoute>} />
        <Route element={<PageContainer />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/itineraries/new" element={<ProtectedRoute><TripForm /></ProtectedRoute>} />
          <Route path="/itineraries/:id/edit" element={<ProtectedRoute><TripForm /></ProtectedRoute>} />
        </Route>
      </Route>

      <Route path="/admin" element={<ProtectedRoute adminOnly><AdminLayout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="destinations" element={<ManageDestinations />} />
        <Route path="destinations/new" element={<DestinationForm />} />
        <Route path="destinations/:id/edit" element={<DestinationForm />} />
        <Route path="import" element={<AdminImport />} />
        <Route path="users" element={<ManageUsers />} />
        <Route path="itineraries" element={<ManageItineraries />} />
        <Route path="reviews" element={<Reviews />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}