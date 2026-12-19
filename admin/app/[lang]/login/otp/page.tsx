"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";

import AuthCard from "../../../../components/AuthCard";
import { usePageTitle, useLang } from "../../../../components/Session";
import Button from "../../../../components/ui/Button";
import { TextField } from "../../../../components/ui/Field";
import { api, ApiError } from "../../../../lib/api";
import { authErrorText } from "../../../../lib/authErrors";
import { safeNext } from "../../../../lib/nav";

function OtpForm() {
  const { lang, t } = useLang();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"), lang);
  const [recovery, setRecovery] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  usePageTitle(t.auth.otpTitle);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("auth/otp/verify", { method: "POST", body: { code: new FormData(e.currentTarget).get("code") } });
      router.replace(next);
    } catch (err) {
      setBusy(false);
      if (!(err instanceof ApiError)) return setError(authErrorText(err, t.auth.errors));
      if (err.status === 403) return router.replace(`/${lang}/login`); // the password step expired
      if (err.status === 409) return router.replace(`/${lang}/login/setup?next=${encodeURIComponent(next)}`);
      setError(authErrorText(err, t.auth.errors));
    }
  }

  return (
    <AuthCard title={t.auth.otpTitle}>
      <form className="form" onSubmit={submit}>
        <p className="muted">{recovery ? t.auth.recoveryHint : t.auth.otpText}</p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <TextField
          key={recovery ? "recovery" : "app"}
          label={recovery ? t.auth.recoveryCode : t.auth.code}
          name="code"
          required
          autoFocus
          autoComplete="one-time-code"
          inputMode={recovery ? "text" : "numeric"}
          pattern={recovery ? undefined : "[0-9 ]{6,7}"}
          maxLength={recovery ? 32 : 7}
        />
        <Button type="submit" variant="primary" loading={busy}>
          {t.auth.verify}
        </Button>
        <Button variant="ghost" onClick={() => setRecovery((v) => !v)}>
          {recovery ? t.auth.useApp : t.auth.useRecovery}
        </Button>
      </form>
    </AuthCard>
  );
}

export default function OtpPage() {
  return (
    <Suspense>
      <OtpForm />
    </Suspense>
  );
}
