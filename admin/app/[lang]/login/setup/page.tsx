"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";

import AuthCard from "../../../../components/AuthCard";
import { usePageTitle, useLang } from "../../../../components/Session";
import Button from "../../../../components/ui/Button";
import { TextField } from "../../../../components/ui/Field";
import { Loading } from "../../../../components/ui/Loading";
import { useToast } from "../../../../components/ui/Toast";
import { api, ApiError } from "../../../../lib/api";
import { safeNext } from "../../../../lib/nav";

type Setup = { otpauth_url: string; qr_svg: string };

function SetupForm() {
  const { lang, t } = useLang();
  const router = useRouter();
  const toast = useToast();
  const next = safeNext(useSearchParams().get("next"), lang);
  const [setup, setSetup] = useState<Setup | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  usePageTitle(t.auth.setupTitle);

  useEffect(() => {
    api<Setup>("auth/otp/setup")
      .then(setSetup)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 409) router.replace(`/${lang}/login/otp?next=${encodeURIComponent(next)}`);
        else router.replace(`/${lang}/login`);
      });
  }, [lang, next, router]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const out = await api<{ recovery_codes: string[] }>("auth/otp/confirm", {
        method: "POST",
        body: { code: new FormData(e.currentTarget).get("code") },
      });
      setCodes(out.recovery_codes);
    } catch (err) {
      setError(err instanceof ApiError ? (err.status === 429 ? t.auth.tooMany : t.auth.wrongCode) : t.errors.network);
    }
    setBusy(false);
  }

  if (codes) {
    return (
      <AuthCard title={t.auth.codesTitle}>
        <p>{t.auth.codesText}</p>
        <ol className="codes">
          {codes.map((code) => (
            <li key={code}>
              <code>{code}</code>
            </li>
          ))}
        </ol>
        <div className="row">
          <Button onClick={() => navigator.clipboard?.writeText(codes.join("\n")).then(() => toast("success", t.auth.copied))}>
            {t.auth.copy}
          </Button>
          <Button variant="primary" onClick={() => router.replace(next)}>
            {t.auth.codesSaved}
          </Button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t.auth.setupTitle}>
      {!setup ? (
        <Loading label={t.table.loading} />
      ) : (
        <form className="form" onSubmit={submit}>
          <p>{t.auth.setupStep1}</p>
          <p>{t.auth.setupStep2}</p>
          {/* Our own server-made SVG, shown as an image (never inserted as HTML). */}
          <img className="qr" src={`data:image/svg+xml;utf8,${encodeURIComponent(setup.qr_svg)}`} alt={t.auth.qrAlt} width={200} height={200} />
          <details>
            <summary>{t.auth.manualKey}</summary>
            <code className="break">{setup.otpauth_url}</code>
          </details>
          <p>{t.auth.setupStep3}</p>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <TextField label={t.auth.code} name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} />
          <Button type="submit" variant="primary" loading={busy}>
            {t.auth.connect}
          </Button>
        </form>
      )}
    </AuthCard>
  );
}

export default function SetupPage() {
  return (
    <Suspense>
      <SetupForm />
    </Suspense>
  );
}
