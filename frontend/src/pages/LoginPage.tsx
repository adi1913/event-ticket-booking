import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation } from "react-router-dom";

import { AuthShell } from "../components/common/AuthShell";
import { Button } from "../components/ui/Button";
import { Input, PasswordInput } from "../components/ui/Input";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { loginSchema, type LoginForm } from "../schemas/auth";
import { getErrorMessage } from "../utils/errors";

export function LoginPage() {
  useDocumentTitle("Log in");
  const { user, login } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/events";
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  if (user) return <Navigate to={from} replace />;

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const signedIn = await login(values.email, values.password);
      toast.success(`Welcome back, ${signedIn.full_name.split(" ")[0]}.`);
    } catch (e) {
      setServerError(getErrorMessage(e));
    }
  });

  return (
    <AuthShell title="Welcome back" subtitle="Log in to see your bookings and reserve tickets.">
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {serverError && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-medium text-danger">{serverError}</p>}
        <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <PasswordInput label="Password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>Log in</Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-muted">
        New to Encore? <Link to="/register" state={{ from }} className="font-bold text-ink underline underline-offset-4 hover:text-accent-strong">Create an account</Link>
      </p>
    </AuthShell>
  );
}
