import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AdminRoute, ProtectedRoute } from "../src/components/common/RouteGuards";
import { useAuth } from "../src/context/AuthContext";
import type { Role } from "../src/types";

vi.mock("../src/context/AuthContext", () => ({ useAuth: vi.fn() }));

function setAuth(role: Role | null, loading = false) {
  vi.mocked(useAuth).mockReturnValue({
    user: role ? { id: 1, full_name: "Test", email: "t@example.com", role, created_at: "2026-01-01T00:00:00Z" } : null,
    loading,
    isAdmin: role === "admin",
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  });
}

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route path="/events" element={<p>Events page</p>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/bookings" element={<p>Bookings page</p>} />
        </Route>
        <Route path="/admin" element={<AdminRoute />}>
          <Route index element={<p>Admin page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("route guards", () => {
  beforeEach(() => vi.clearAllMocks());

  it("redirects signed-out visitors from protected pages to login", () => {
    setAuth(null);
    renderAt("/bookings");
    expect(screen.getByText("Login page")).toBeInTheDocument();
  });

  it("lets signed-in users through", () => {
    setAuth("user");
    renderAt("/bookings");
    expect(screen.getByText("Bookings page")).toBeInTheDocument();
  });

  it("does not redirect while the saved session is still being verified", () => {
    setAuth(null, true);
    renderAt("/bookings");
    expect(screen.queryByText("Login page")).not.toBeInTheDocument();
    expect(screen.queryByText("Bookings page")).not.toBeInTheDocument();
  });

  it("blocks normal users from the admin area", () => {
    setAuth("user");
    renderAt("/admin");
    expect(screen.getByText("Admins only")).toBeInTheDocument();
    expect(screen.queryByText("Admin page")).not.toBeInTheDocument();
  });

  it("lets admins into the admin area", () => {
    setAuth("admin");
    renderAt("/admin");
    expect(screen.getByText("Admin page")).toBeInTheDocument();
  });

  it("sends signed-out visitors from the admin area to login", () => {
    setAuth(null);
    renderAt("/admin");
    expect(screen.getByText("Login page")).toBeInTheDocument();
  });
});
