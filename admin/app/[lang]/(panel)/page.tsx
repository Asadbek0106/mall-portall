"use client";

import Link from "next/link";

import { usePageTitle, useSession } from "../../../components/Session";
import { fill } from "../../../lib/i18n";
import { visibleNav } from "../../../lib/nav";

// Until the dashboard (Stage 13b): a start page with the user's sections.
export default function HomePage() {
  const { me, lang, t } = useSession();
  usePageTitle(t.nav.home);
  const sections = visibleNav(me.permissions).filter((item) => item.key !== "home");
  return (
    <>
      <div className="page-head">
        <h1>{fill(t.shell.homeTitle, { name: me.first_name || me.username })}</h1>
      </div>
      <p className="muted">{sections.length ? t.shell.homeText : t.shell.homeEmpty}</p>
      {sections.length > 0 && (
        <ul className="tiles">
          {sections.map((item) => (
            <li key={item.key}>
              <Link className="tile" href={`/${lang}${item.path}`}>
                {t.nav[item.key]}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
