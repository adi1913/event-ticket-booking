import { Route, Routes } from "react-router-dom";

import { AdminLayout } from "./components/admin/AdminLayout";
import { AdminRoute, ProtectedRoute } from "./components/common/RouteGuards";
import { ScrollToTop } from "./components/common/ScrollToTop";
import { Layout } from "./components/layout/Layout";
import { AddEventPage } from "./pages/AddEventPage";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { EditEventPage } from "./pages/EditEventPage";
import { EventDetailsPage } from "./pages/EventDetailsPage";
import { ExploreEventsPage } from "./pages/ExploreEventsPage";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { ManageEventsPage } from "./pages/ManageEventsPage";
import { MyBookingsPage } from "./pages/MyBookingsPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ProfilePage } from "./pages/ProfilePage";
import { RegisterPage } from "./pages/RegisterPage";

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<LandingPage />} />
          <Route path="events" element={<ExploreEventsPage />} />
          <Route path="events/:id" element={<EventDetailsPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="bookings" element={<MyBookingsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          <Route path="admin" element={<AdminRoute />}>
            <Route element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="events" element={<ManageEventsPage />} />
              <Route path="events/new" element={<AddEventPage />} />
              <Route path="events/:id/edit" element={<EditEventPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  );
}
