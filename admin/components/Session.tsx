"use client";

import { useParams, usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { api, ApiError, fieldErrors } from "../lib/api";
import { getDictionary, type Dictionary } from "../lib/i18n";
import { isLocale, type Locale } from "../lib/locale";
import { Loading } from "./ui/Loading";
import { useToast } from "./ui/Toast";

export type Me = {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  role: "superadmin" | "content_manager" | "analyst" | null;
  is_superuser: boolean;
  verified: boolean;
  otp_configured: boolean;
  permissions: string[];
  demo_data: boolean; // invented seed_demo data is in the database (PRD A9)
};

type Session = {
  me: Me;
  lang: Locale;
  t: Dictionary;
  can: (perm: string) => boolean;
  /** Shows the right message for a failed call; returns field errors for forms (400). */
  handleError: (error: unknown) => Record<string, string>;
};

const SessionContext = createContext<Session | null>(null);

export function useLang(): { lang: Locale; t: Dictionary } {
  const params = useParams<{ lang: string }>();
  const lang: Locale = isLocale(params?.lang ?? "") ? (params.lang as Locale) : "uz";
  return { lang, t: getDictionary(lang) };
}

/**
 * Loads GET /me. Not logged in -> login page; password done but no code -> the code page.
 * Everything inside renders only for a verified staff user (the server checks again on every call).
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const { lang, t } = useLang();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const [me, setMe] = useState<Me | null>(null);

  const toLogin = useCallback(() => {
    router.replace(`/${lang}/login?next=${encodeURIComponent(pathname ?? `/${lang}`)}`);
  }, [lang, pathname, router]);

  useEffect(() => {
    let alive = true;
    api<Me>("me")
      .then((data) => {
        if (!alive) return;
        if (!data.verified) router.replace(`/${lang}/login/${data.otp_configured ? "otp" : "setup"}`);
        else setMe(data);
      })
      .catch(() => alive && toLogin());
    return () => {
      alive = false;
    };
  }, [lang, router, toLogin]);

  const handleError = useCallback(
    (error: unknown): Record<string, string> => {
      if (error instanceof ApiError) {
        if (error.status === 400) {
          toast("danger", t.errors.form);
          return fieldErrors(error.data);
        }
        if (error.status === 403) {
          // Either the session ended (8 h idle, logged out elsewhere) or the role lacks the right.
          api<Me>("me")
            .then((data) => (data.verified ? toast("danger", t.errors.forbidden) : toLogin()))
            .catch(() => {
              toast("info", t.auth.sessionEnded);
              toLogin();
            });
          return {};
        }
        if (error.data.code === "database_unavailable") {
          toast("danger", t.auth.errors.database);
          return {};
        }
        if (error.status === 429) {
          toast("danger", t.auth.errors.tooMany);
          return {};
        }
        if (error.status >= 500) {
          toast("danger", t.auth.errors.server); // the backend is down or failed
          return {};
        }
        const detail = fieldErrors(error.data)._;
        toast("danger", detail && error.status === 409 ? detail : t.errors.unknown);
        return {};
      }
      toast("danger", t.errors.network);
      return {};
    },
    [t, toLogin, toast],
  );

  if (!me) return <Loading label={t.table.loading} />;
  const value: Session = { me, lang, t, can: (perm) => me.permissions.includes(perm), handleError };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession outside SessionProvider");
  return session;
}

/** Sets the browser tab title (WCAG 2.4.2: each page has its own title). */
export function usePageTitle(title: string) {
  const { t } = useLang();
  useEffect(() => {
    document.title = `${title} — ${t.appName}`;
  }, [title, t.appName]);
}
