"use client";

import { useState, type FormEvent } from "react";

import { usePageTitle, useSession } from "../../../../components/Session";
import Badge from "../../../../components/ui/Badge";
import Button from "../../../../components/ui/Button";
import { TextField } from "../../../../components/ui/Field";
import Modal from "../../../../components/ui/Modal";
import { useToast } from "../../../../components/ui/Toast";
import { api } from "../../../../lib/api";
import { withPasswordErrors } from "../../../../lib/passwordErrors";

/** The signed-in person's own account: change the password, get new recovery codes (gap review #10). */
export default function AccountPage() {
  const { me, t } = useSession();
  const a = t.account;
  usePageTitle(a.title);
  const name = [me.first_name, me.last_name].filter(Boolean).join(" ") || me.username;
  return (
    <>
      <div className="page-head">
        <h1>{a.title}</h1>
      </div>
      <section className="panel form-section" aria-labelledby="account-who">
        <h2 id="account-who">{a.who}</h2>
        <dl className="facts">
          <dt>{a.name}</dt>
          <dd>{name}</dd>
          <dt>{a.username}</dt>
          <dd>
            <code>{me.username}</code>
          </dd>
          <dt>{a.role}</dt>
          <dd>{me.role ? <Badge tone="accent">{t.shell.roles[me.role]}</Badge> : "—"}</dd>
        </dl>
      </section>
      <PasswordForm />
      <RecoveryCodes />
    </>
  );
}

type PasswordValues = { old_password: string; new_password: string; repeat: string };
const EMPTY: PasswordValues = { old_password: "", new_password: "", repeat: "" };

function PasswordForm() {
  const { t, handleError } = useSession();
  const a = t.account;
  const toast = useToast();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function change(key: keyof PasswordValues, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!values.old_password) local.old_password = t.form.requiredError;
    if (!values.new_password) local.new_password = t.form.requiredError;
    if (values.new_password && values.repeat !== values.new_password) local.repeat = a.mismatch;
    if (values.new_password && values.new_password === values.old_password) local.new_password = a.sameAsOld;
    if (Object.keys(local).length) return setErrors(local);
    setSaving(true);
    try {
      await api("auth/password", { method: "POST", body: { old_password: values.old_password, new_password: values.new_password } });
      setValues(EMPTY);
      setErrors({});
      toast("success", a.passwordChanged);
    } catch (err) {
      setErrors(withPasswordErrors(handleError(err), err, ["old_password", "new_password"], t.passwordErrors));
    }
    setSaving(false);
  }

  const err = (key: string) => errors[key] || undefined;
  return (
    <form className="panel form-section" onSubmit={submit} noValidate aria-labelledby="account-password">
      <h2 id="account-password">{a.passwordTitle}</h2>
      <p className="muted">{a.passwordText}</p>
      <TextField label={a.oldPassword} type="password" autoComplete="current-password" required requiredLabel={t.form.required} value={values.old_password} error={err("old_password")} onChange={(e) => change("old_password", e.target.value)} maxLength={128} />
      <div className="form-row">
        <TextField label={a.newPassword} hint={a.newPasswordHint} type="password" autoComplete="new-password" required requiredLabel={t.form.required} value={values.new_password} error={err("new_password")} onChange={(e) => change("new_password", e.target.value)} maxLength={128} />
        <TextField label={a.repeatPassword} type="password" autoComplete="new-password" required requiredLabel={t.form.required} value={values.repeat} error={err("repeat")} onChange={(e) => change("repeat", e.target.value)} maxLength={128} />
      </div>
      <div className="form-actions">
        <Button type="submit" variant="primary" loading={saving} loadingLabel={t.actions.saving}>
          {a.changePassword}
        </Button>
      </div>
    </form>
  );
}

function RecoveryCodes() {
  const { t, handleError } = useSession();
  const a = t.account;
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function close() {
    setConfirm(false);
    setPassword("");
    setError("");
  }

  async function renew() {
    if (!password) return setError(t.form.requiredError);
    setBusy(true);
    try {
      const out = await api<{ recovery_codes: string[] }>("auth/recovery-codes", { method: "POST", body: { password } });
      setCodes(out.recovery_codes);
      toast("success", a.codesRenewed);
      close();
    } catch (err) {
      const errors = withPasswordErrors(handleError(err), err, ["password"], t.passwordErrors);
      if (errors.password) setError(errors.password);
    }
    setBusy(false);
  }

  return (
    <section className="panel form-section" aria-labelledby="account-codes">
      <h2 id="account-codes">{a.codesTitle}</h2>
      <p className="muted">{a.codesText}</p>
      {codes ? (
        <div aria-live="polite">
          <p>
            <strong>{a.codesOnce}</strong>
          </p>
          <ol className="codes">
            {codes.map((code) => (
              <li key={code}>
                <code>{code}</code>
              </li>
            ))}
          </ol>
          <div className="row">
            <Button onClick={() => navigator.clipboard?.writeText(codes.join("\n")).then(() => toast("success", t.auth.copied))}>{t.auth.copy}</Button>
            <Button variant="ghost" onClick={() => setCodes(null)}>
              {a.codesHide}
            </Button>
          </div>
        </div>
      ) : (
        <Button onClick={() => setConfirm(true)}>{a.codesRenew}</Button>
      )}
      <Modal
        open={confirm}
        onClose={close}
        title={a.codesConfirmTitle}
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              {t.actions.cancel}
            </Button>
            <Button variant="primary" onClick={renew} loading={busy} loadingLabel={t.actions.saving}>
              {a.codesConfirm}
            </Button>
          </>
        }
      >
        <p>{a.codesConfirmText}</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            renew();
          }}
          noValidate
        >
          <TextField label={a.oldPassword} hint={a.codesPasswordHint} type="password" autoComplete="current-password" required requiredLabel={t.form.required} value={password} error={error || undefined} onChange={(e) => { setPassword(e.target.value); setError(""); }} maxLength={128} />
        </form>
      </Modal>
    </section>
  );
}
