import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthProvider } from "../src/context/AuthContext";
import { ToastProvider } from "../src/context/ToastContext";
import { LoginPage } from "../src/pages/LoginPage";
import { authService } from "../src/services/authService";

vi.mock("../src/services/authService", () => ({
  authService: { login: vi.fn(), register: vi.fn(), me: vi.fn() },
}));

const signedIn = {
  access_token: "token-123",
  token_type: "bearer",
  user: { id: 1, full_name: "Asha Rao", email: "asha@example.com", role: "user" as const, created_at: "2026-01-01T00:00:00Z" },
};

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/events" element={<p>Events page</p>} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe("LoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("shows validation messages and does not call the API for an empty form", async () => {
    const user = userEvent.setup();
    renderLogin();
    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByText("Enter your email")).toBeInTheDocument();
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
    expect(authService.login).not.toHaveBeenCalled();
  });

  it("rejects a malformed email before calling the API", async () => {
    const user = userEvent.setup();
    renderLogin();
    await user.type(screen.getByLabelText("Email"), "not-an-email");
    await user.type(screen.getByLabelText("Password"), "whatever1");
    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
    expect(authService.login).not.toHaveBeenCalled();
  });

  it("logs in, stores the token and navigates onward", async () => {
    vi.mocked(authService.login).mockResolvedValue(signedIn);
    const user = userEvent.setup();
    renderLogin();
    await user.type(screen.getByLabelText("Email"), "asha@example.com");
    await user.type(screen.getByLabelText("Password"), "Passw0rd1");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Events page")).toBeInTheDocument();
    expect(authService.login).toHaveBeenCalledWith({ email: "asha@example.com", password: "Passw0rd1" });
    expect(localStorage.getItem("encore.token")).toBe("token-123");
  });

  it("shows the server's error message when credentials are wrong", async () => {
    vi.mocked(authService.login).mockRejectedValue(
      new AxiosError("Unauthorized", "ERR_BAD_REQUEST", undefined, undefined, { status: 401, data: { detail: "Incorrect email or password" } } as never),
    );
    const user = userEvent.setup();
    renderLogin();
    await user.type(screen.getByLabelText("Email"), "asha@example.com");
    await user.type(screen.getByLabelText("Password"), "WrongPass1");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect email or password");
    expect(screen.queryByText("Events page")).not.toBeInTheDocument();
  });

  it("toggles password visibility", async () => {
    const user = userEvent.setup();
    renderLogin();
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(input).toHaveAttribute("type", "password");
  });
});
