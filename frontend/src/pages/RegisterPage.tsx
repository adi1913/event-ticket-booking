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
import { registerSchema, type RegisterForm } from "../schemas/auth";
import { getErrorMessage } from "../utils/errors";

export function RegisterPage() {
  useDocumentTitle("Create account");
  const { user, register: registerUser } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/events";
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { full_name: "", email: "", password: "", confirm_password: "" },
  });

  if (user) return <Navigate to={from} replace />;

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const created = await registerUser(values.full_name, values.email, values.password);
      toast.success(`Account created. Welcome, ${created.full_name.split(" ")[0]}.`);
    } catch (e) {
      setServerError(getErrorMessage(e));
    }
  });

  return (
    <AuthShell title="Create your account" subtitle="It takes under a minute. No payment details needed.">
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {serverError && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-medium text-danger">{serverError}</p>}
        <Input label="Full name" autoComplete="name" error={errors.full_name?.message} {...register("full_name")} />
        <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <PasswordInput label="Password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number." error={errors.password?.message} {...register("password")} />
        <PasswordInput label="Confirm password" autoComplete="new-password" error={errors.confirm_password?.message} {...register("confirm_password")} />
        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>Create account</Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-muted">
        Already have an account? <Link to="/login" state={{ from }} className="font-bold text-ink underline underline-offset-4 hover:text-accent-strong">Log in</Link>
      </p>
    </AuthShell>
  );
}
