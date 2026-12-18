"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { usePageTitle, useSession } from "../../../../../components/Session";
import Button from "../../../../../components/ui/Button";
import { Loading } from "../../../../../components/ui/Loading";
import Modal from "../../../../../components/ui/Modal";
import { useToast } from "../../../../../components/ui/Toast";
import { api, apiAll, ApiError } from "../../../../../lib/api";
import { floorName } from "../../../../../lib/format";
import { fill } from "../../../../../lib/i18n";
import type { Floor, PlanCheck, Store, Zone } from "../../../../../lib/types";

type Move = { zone: Zone; store: Store; old: string };

// Plans carry no colours: the site paints them with its CSS (frontend/app/globals.css); the preview uses the light sand tokens from tokens.css.
// The preview adds the same rules inside the file, then still shows it as an <img>, where scripts never run.
const PLAN_STYLE =
  "<style>.outline{fill:#fff;stroke:#d6c9b2;stroke-width:2}.corridor{fill:#ece2d1}" +
  ".zone{fill:#e4d6be;stroke:#d6c9b2;stroke-width:2}.decor-icon rect{fill:#fff;stroke:#5a5042;stroke-width:2}" +
  ".decor-icon path{fill:none;stroke:#5a5042;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}" +
  ".lift path{fill:#5a5042;stroke:none}.hit{fill:transparent;stroke:none}</style>";

/** A same-origin object URL of the uploaded plan with the site's colours added. */
function usePlanPreview(url: string | null): string | null {
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => {
    if (!url) return setPreview(null);
    let objectUrl: string | null = null;
    let alive = true;
    fetch(url, { credentials: "same-origin" })
      .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
      .then((svg) => {
        if (!alive) return;
        const styled = svg.replace(/<svg\b[^>]*>/, (open) => open + PLAN_STYLE);
        objectUrl = URL.createObjectURL(new Blob([styled], { type: "image/svg+xml" }));
        setPreview(objectUrl);
      })
      .catch(() => alive && setPreview(url)); // fall back to the plain file
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);
  return preview;
}

export default function FloorPage() {
  const { id } = useParams<{ id: string }>();
  const { lang, t, can, handleError } = useSession();
  const f = t.floors;
  const toast = useToast();
  const [floor, setFloor] = useState<Floor | null>(null);
  const [zones, setZones] = useState<Zone[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [missing, setMissing] = useState(false);
  const [busyZone, setBusyZone] = useState<number | null>(null);
  const [move, setMove] = useState<Move | null>(null);
  const title = floor ? floorName(floor, t.stores.floorLabel) : f.title;
  usePageTitle(title);
  const mayLink = can("catalog.change_zone") && can("catalog.change_store");

  const loadStores = useCallback(() => apiAll<Store>("stores").then(setStores), []);

  useEffect(() => {
    Promise.all([api<Floor>(`floors/${id}`), api<Zone[]>(`floors/${id}/zones`), loadStores()])
      .then(([fl, zs]) => {
        setFloor(fl);
        setZones(zs);
      })
      .catch((err) => (err instanceof ApiError && err.status === 404 ? setMissing(true) : handleError(err)));
  }, [id, handleError, loadStores]);

  async function link(zone: Zone, storeId: number | null) {
    setBusyZone(zone.id);
    try {
      const saved = await api<Zone>(`zones/${zone.id}/store`, { method: "POST", body: { store: storeId } });
      setZones((all) =>
        all.map((z) => {
          if (z.id === saved.id) return saved;
          return saved.store && z.store?.id === saved.store.id ? { ...z, store: null } : z; // it left its old zone here
        }),
      );
      toast("success", fill(storeId ? f.linked : f.freed, { zone: zone.code }));
      await loadStores();
    } catch (err) {
      handleError(err);
    }
    setBusyZone(null);
    setMove(null);
  }

  function choose(zone: Zone, value: string) {
    if (!value) return link(zone, null);
    const store = stores.find((st) => st.id === Number(value));
    if (!store) return;
    if (store.zone_code && store.zone !== zone.id) setMove({ zone, store, old: store.zone_code }); // ask before moving
    else link(zone, store.id);
  }

  const back = (
    <Link className="back-link" href={`/${lang}/floors`}>
      ← {f.title}
    </Link>
  );
  if (missing) {
    return (
      <>
        {back}
        <p role="alert">{f.notFound}</p>
      </>
    );
  }
  if (!floor) return <Loading label={t.table.loading} />;

  return (
    <>
      {back}
      <div className="page-head">
        <h1>{title}</h1>
      </div>

      <section className="panel form-section" aria-labelledby="zones-title">
        <h2 id="zones-title">{f.zonesTitle}</h2>
        {zones.length === 0 ? (
          <p className="muted">{f.zonesEmpty}</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <caption className="visually-hidden">{fill(f.zonesCaption, { floor: title })}</caption>
              <thead>
                <tr>
                  <th scope="col">{f.colZone}</th>
                  <th scope="col">{f.colStore}</th>
                </tr>
              </thead>
              <tbody>
                {zones.map((zone) => (
                  <tr key={zone.id}>
                    <th scope="row" className="num">
                      {zone.code}
                    </th>
                    <td>
                      {mayLink ? (
                        <select
                          className="select"
                          aria-label={fill(f.storeLabel, { zone: zone.code })}
                          value={zone.store?.id ?? ""}
                          disabled={busyZone !== null}
                          onChange={(e) => choose(zone, e.target.value)}
                        >
                          <option value="">{f.free}</option>
                          {stores.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.zone_code && st.zone !== zone.id ? fill(f.storeOn, { name: st.name, zone: st.zone_code }) : st.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        zone.store?.name ?? <span className="muted">{f.free}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Plan floor={floor} title={title} onChange={setFloor} editable={can("catalog.change_floor")} />

      <Modal
        open={move !== null}
        onClose={() => setMove(null)}
        title={move ? fill(f.moveTitle, { name: move.store.name, zone: move.zone.code }) : ""}
        footer={
          <>
            <Button variant="ghost" onClick={() => setMove(null)} autoFocus>
              {t.actions.cancel}
            </Button>
            <Button variant="primary" loading={busyZone !== null} onClick={() => move && link(move.zone, move.store.id)}>
              {f.moveConfirm}
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>{move ? fill(f.moveText, { old: move.old }) : ""}</p>
      </Modal>
    </>
  );
}

function Plan({ floor, title, onChange, editable }: { floor: Floor; title: string; onChange: (f: Floor) => void; editable: boolean }) {
  const { t, handleError } = useSession();
  const f = t.floors;
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [check, setCheck] = useState<PlanCheck | null>(null);
  const preview = usePlanPreview(floor.plan_url);

  async function upload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError("");
    const form = new FormData();
    form.append("file", file);
    try {
      const result = await api<PlanCheck>(`floors/${floor.id}/plan`, { method: "POST", form });
      setCheck(result);
      onChange(result.floor);
      toast("success", f.uploaded);
    } catch (err) {
      setError(handleError(err).file ?? "");
    }
    if (input.current) input.current.value = "";
    setUploading(false);
  }

  return (
    <section className="panel form-section" aria-labelledby="plan-title">
      <h2 id="plan-title">{f.planTitle}</h2>
      <p className="note">{fill(f.planNote, { file: floor.svg_file || "—" })}</p>
      {floor.plan_url && preview ? (
        // An <img> never runs scripts inside an SVG; the server cleaned the file as well (adminapi/uploads.py).
        // eslint-disable-next-line @next/next/no-img-element
        <img className="plan-preview" src={preview} alt={fill(f.planAlt, { floor: title })} />
      ) : (
        !floor.plan_url && <p className="muted">{f.noPlan}</p>
      )}
      {check && (
        <div className="check" role="status">
          <h3>{f.checkTitle}</h3>
          <p>{fill(f.shapesFound, { n: check.shapes.length })}</p>
          {check.zones_without_shape.length > 0 ? (
            <p>
              {f.zonesWithoutShape} <span className="num">{check.zones_without_shape.join(", ")}</span>
            </p>
          ) : (
            <p>{f.allMatch}</p>
          )}
          {check.shapes_without_zone.length > 0 && (
            <p>
              {f.shapesWithoutZone} <span className="num">{check.shapes_without_zone.join(", ")}</span>
            </p>
          )}
        </div>
      )}
      {editable && (
        <div className="field">
          <label className="field__label" htmlFor="plan-upload">
            {f.upload}
          </label>
          <input ref={input} id="plan-upload" type="file" accept=".svg,image/svg+xml" aria-describedby="plan-hint" disabled={uploading} onChange={(e) => upload(e.target.files?.[0])} />
          <span className="field__hint" id="plan-hint">
            {f.uploadHint}
          </span>
          {error && (
            <span className="field__error" role="alert">
              {error}
            </span>
          )}
        </div>
      )}
    </section>
  );
}
