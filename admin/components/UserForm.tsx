"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { api, ApiError } from "../lib/api";
import { formatDateTime } from "../lib/format";
import { fill } from "../lib/i18n";
import { withPasswordErrors } from "../lib/passwordErrors";
import type { PanelUserRow, Role } from "../lib/types";
import { usePageTitle, useSession } from "./Session";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import { Checkbox, TextField } from "./ui/Field";
import { Loading } from "./ui/Loading";
import Modal from "./ui/Modal";
import { useToast } from "./ui/Toast";

const ROLES: Role[] = ["content_manager", "analyst", "superadmin"];
type Values = { username: string; first_name: string; last_name: string; email: string; role: Role; is_active: boolean; password: string };
const EMPTY: Values = { username: "", first_name: "", last_name: "", email: "", role: "content_manager", is_active: true, password: "" };

/** Superadmin only (the server refuses everyone else). id = null creates a user. */
export default function UserForm({ id }: { id: number | null }) {
  const { me, lang, t, handleError } = useSession();
  const u = t.users;
  const toast = useToast();
  const router = useRouter();
  const [user, setUser] = useState<PanelUserRow | null>(null);
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(!id);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<"" | "reset" | "logout">("");
  const [busy, setBusy] = useState(false);
  const self = id === me.id;
  usePageTitle(user ? `${u.editTitle}: ${user.username}` : u.newTitle);

  useEffect(() => {
    if (!id) return;
    api<PanelUserRow>(`users/${id}`)
      .then((row) => {
        setUser(row);
        setValues({ ...EMPTY, ...row, role: row.role ?? "content_manager", password: "" });
      })
      .catch((err) => (err instanceof ApiError && err.status === 404 ? setMissing(true) : handleError(err)))
      .finally(() => setReady(true));
  }, [id, handleError]);

  function change<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { password, username, role, is_active, ...rest } = values;
    // Only changed role / status are sent, so a save of one's own name never trips the "own role" guard.
    const body: Record<string, unknown> = id ? { ...rest } : { ...rest, username, role, is_active, password };
    if (id && role !== user?.role) body.role = role;
    if (id && is_active !== user?.is_active) body.is_active = is_active;
    try {
      const saved = await api<PanelUserRow>(id ? `users/${id}` : "users", { method: id ? "PATCH" : "POST", body });
      setErrors({});
      if (id) {
        setUser(saved);
        toast("success", u.saved);
      } else {
        toast("success", u.created);
        router.replace(`/${lang}/users/${saved.id}`);
      }
    } catch (err) {
      setErrors(withPasswordErrors(handleError(err), err, ["password"], t.passwordErrors));
    }
    setSaving(false);
  }

  async function act() {
    if (!user || !confirm) return;
    setBusy(true);
    try {
      const saved = await api<PanelUserRow>(`users/${user.id}/${confirm === "reset" ? "reset-2fa" : "logout-all"}`, { method: "POST" });
      setUser(saved);
      toast("success", confirm === "reset" ? u.reset2faDone : u.logoutAllDone);
    } catch (err) {
      handleError(err);
    }
    setBusy(false);
    setConfirm("");
  }

  if (!ready) return <Loading label={t.table.loading} />;
  const back = (
    <Link className="back-link" href={`/${lang}/users`}>
      ← {u.title}
    </Link>
  );
  if (missing) {
    return (
      <>
        {back}
        <p role="alert">{u.notFound}</p>
      </>
    );
  }
  const err = (key: string) => errors[key] || undefined;
  const who = user ? [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username : "";

  return (
    <>
      {back}
      <div className="page-head">
        <h1>{user ? `${u.editTitle}: ${user.username}` : u.newTitle}</h1>
        {user && <Badge tone={user.is_active ? "success" : "danger"}>{user.is_active ? u.active : u.blocked}</Badge>}
      </div>
      <form className="form" onSubmit={submit} noValidate>
        {errors._ && (
          <p className="form-error" role="alert">
            {errors._}
          </p>
        )}
        <div className="panel form-section">
          {user ? (
            <dl className="facts">
              <dt>{u.username}</dt>
              <dd>
                <strong>{user.username}</strong>
              </dd>
              <dt>{u.lastLogin}</dt>
              <dd>{user.last_login ? formatDateTime(user.last_login, lang) : u.never}</dd>
              <dt>{u.joined}</dt>
              <dd>{formatDateTime(user.date_joined, lang)}</dd>
            </dl>
          ) : (
            <TextField label={u.username} hint={u.usernameHint} required requiredLabel={t.form.required} autoComplete="off" value={values.username} error={err("username")} onChange={(e) => change("username", e.target.value)} maxLength={150} />
          )}
          <div className="form-row">
            <TextField label={u.firstName} value={values.first_name} error={err("first_name")} onChange={(e) => change("first_name", e.target.value)} maxLength={150} />
            <TextField label={u.lastName} value={values.last_name} error={err("last_name")} onChange={(e) => change("last_name", e.target.value)} maxLength={150} />
          </div>
          <TextField label={u.email} type="email" value={values.email} error={err("email")} onChange={(e) => change("email", e.target.value)} maxLength={254} />
          {!user && (
            <TextField label={u.password} hint={u.passwordHint} type="password" required requiredLabel={t.form.required} autoComplete="new-password" value={values.password} error={err("password")} onChange={(e) => change("password", e.target.value)} maxLength={128} />
          )}
        </div>
        <fieldset className="panel form-section" disabled={self}>
          <legend className="visually-hidden">{u.role}</legend>
          {self && <p className="note">{u.selfNote}</p>}
          <fieldset className="choice-group" aria-describedby={errors.role ? "role-error" : undefined}>
            <legend className="field__label">{u.role}</legend>
            {ROLES.map((role) => (
              <label key={role} className="radio">
                <input type="radio" name="role" value={role} checked={values.role === role} onChange={() => change("role", role)} />
                <span>
                  <strong>{t.shell.roles[role]}</strong>
                  <span className="muted"> — {u.roleHints[role]}</span>
                </span>
              </label>
            ))}
            {errors.role && (
              <span className="field__error" id="role-error" role="alert">
                {errors.role}
              </span>
            )}
          </fieldset>
          <Checkbox label={u.isActive} checked={values.is_active} onChange={(e) => change("is_active", e.target.checked)} />
          {user && <p className="muted" style={{ margin: 0 }}>{u.sessionsNote}</p>}
        </fieldset>
        <div className="form-actions">
          <Button type="submit" variant="primary" loading={saving} loadingLabel={t.actions.saving}>
            {user ? u.save : u.create}
          </Button>
          <Link className="btn btn--ghost" href={`/${lang}/users`}>
            {t.actions.cancel}
          </Link>
        </div>
      </form>

      {user && (
        <section className="panel form-section" aria-labelledby="security-title">
          <h2 id="security-title">{u.securityTitle}</h2>
          <dl className="facts">
            <dt>{u.twoFa}</dt>
            <dd>
              <Badge tone={user.otp_configured ? "success" : "warning"}>{user.otp_configured ? u.on : u.off}</Badge>
            </dd>
          </dl>
          <div className="row">
            {user.otp_configured && (
              <Button variant="danger" onClick={() => setConfirm("reset")}>
                {u.reset2fa}
              </Button>
            )}
            <Button onClick={() => setConfirm("logout")}>{u.logoutAll}</Button>
          </div>
        </section>
      )}

      <Modal
        open={confirm !== ""}
        onClose={() => setConfirm("")}
        title={fill(confirm === "reset" ? u.reset2faTitle : u.logoutAllTitle, { name: who })}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm("")} autoFocus>
              {t.actions.cancel}
            </Button>
            <Button variant="danger" loading={busy} onClick={act}>
              {confirm === "reset" ? u.reset2faConfirm : u.logoutAllConfirm}
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>{confirm === "reset" ? u.reset2faText : u.logoutAllText}</p>
      </Modal>
    </>
  );
}
