import Link from "next/link";

import { getMallInfo, telegramHref, telHref } from "../lib/api";
import { BOT_USERNAME } from "../lib/contact";
import type { getDictionary } from "../lib/i18n";
import { tr, type Locale } from "../lib/locale";
import BrandName from "./BrandName";
import Logo from "./Logo";

/** Contacts, address and hours come from the staff panel; a field that is empty there has no line here.
 *  If the backend does not answer, the footer still shows the brand, the bot and the demo notice. */
export default async function SiteFooter({ lang, t }: { lang: Locale; t: ReturnType<typeof getDictionary> }) {
  const mall = await getMallInfo().catch(() => null);
  const address = mall && tr(mall.address, lang);
  const hours = mall && tr(mall.working_hours, lang);
  return (
    <footer className="site-footer" id="visit">
      <div className="container">
        <div className="footer-grid">
          <Link href={`/${lang}`} className="brand">
            <Logo size={52} />
            <span className="brand-text">
              <BrandName name={t.siteName} />
              <span className="brand-tag">{t.tagline}</span>
            </span>
          </Link>
          <dl className="footer-facts">
            {mall?.phone && (
              <div>
                <dt>{t.about.phone}</dt>
                <dd>
                  <a href={telHref(mall.phone)}>{mall.phone}</a>
                </dd>
              </div>
            )}
            {address && (
              <div>
                <dt>{t.about.address}</dt>
                <dd>{address}</dd>
              </div>
            )}
            {hours && (
              <div>
                <dt>{t.about.hours}</dt>
                <dd>{hours}</dd>
              </div>
            )}
            <div>
              <dt>{t.about.telegram}</dt>
              {mall?.telegram && (
                <dd>
                  <a href={telegramHref(mall.telegram)} target="_blank" rel="noopener noreferrer">
                    @{mall.telegram}
                  </a>
                </dd>
              )}
              <dd>
                <a href={telegramHref(BOT_USERNAME)} target="_blank" rel="noopener noreferrer">
                  {t.footerBot}
                </a>
              </dd>
            </div>
          </dl>
        </div>
        <div className="footer-bottom">
          <span>{t.footer}</span>
          {/* Only when the mall has given its text (OPEN_QUESTIONS #51). */}
          {mall && tr(mall.privacy, lang) && <Link href={`/${lang}/privacy`}>{t.privacy.link}</Link>}
        </div>
      </div>
    </footer>
  );
}
