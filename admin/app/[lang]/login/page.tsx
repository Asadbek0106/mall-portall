"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";

import AuthCard from "../../../components/AuthCard";
import { usePageTitle, useLang } from "../../../components/Session";
import Button from "../../../components/ui/Button";
import { TextField } from "../../../components/ui/Field";
import { api, ApiError } from "../../../lib/api";
import { safeNext } from "../../../lib/nav";

function LoginForm() {
  const { lang, t } = useLang();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"), lang);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  usePageTitle(t.auth.title);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const { otp } = await api<{ otp: "setup" | "required" }>("auth/login", {
        method: "POST",
        body: { username: form.get("username"), password: form.get("password") },
      });
      router.replace(`/${lang}/login/${otp === "setup" ? "setup" : "otp"}?next=${encodeURIComponent(next)}`);
    } catch (err) {
      setError(err instanceof ApiError ? (err.status === 429 ? t.auth.tooMany : t.auth.wrong) : t.errors.network);
      setBusy(false);
    }
  }

  return (
    <AuthCard title={t.auth.title}>
      <form className="form" onSubmit={submit} noValidate={false}>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <TextField label={t.auth.username} name="username" autoComplete="username" required autoFocus />
        <TextField label={t.auth.password} name="password" type="password" autoComplete="current-password" required />
        <Button type="submit" variant="primary" loading={busy}>
          {t.auth.submit}
        </Button>
      </form>
    </AuthCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
