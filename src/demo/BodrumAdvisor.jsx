import { useEffect, useRef, useState } from "react";
import { asset, hotels } from "../data.js";
import { isTrackingReady, readConsent, track } from "../tracking.js";
import { advisorEmailHTML, bodrumShortlistURL } from "./advisorEmail.js";
import "./bodrum-advisor.css";

const formId = "ets-bodrum-advisor";
const storageKey = "ets-bodrum-advisor-requests";
const bodrumHotels = hotels.filter((hotel) => hotel.destination === "Bodrum");
const priorities = ["Sahil", "Dinlenme", "Her şey dahil", "Kararsızım"];

function readRequests() {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
}

export function BodrumAdvisor({ results, favorites, openCookieSettings }) {
  const incoming =
    new URLSearchParams(location.search).get("shortlist")?.split(",") || [];
  const [selected, setSelected] = useState(() => {
    const ids = incoming.length ? incoming : favorites;
    return ids
      .filter(
        (id, index) =>
          ids.indexOf(id) === index &&
          bodrumHotels.some((hotel) => hotel.id === id),
      )
      .slice(0, 3);
  });
  const [open, setOpen] = useState(incoming.length > 0);
  const [priority, setPriority] = useState("Kararsızım");
  const [email, setEmail] = useState(false);
  const [ready, setReady] = useState(isTrackingReady);
  const [receipt, setReceipt] = useState(null);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const requests = useRef(readRequests());
  const choices = [
    ...bodrumHotels.filter((hotel) => selected.includes(hotel.id)),
    ...results.filter((hotel) => !selected.includes(hotel.id)),
  ];

  useEffect(() => {
    const refresh = () => setReady(isTrackingReady());
    window.addEventListener("ets-sdk-status", refresh);
    window.addEventListener("ets-consent-changed", refresh);
    refresh();
    return () => {
      window.removeEventListener("ets-sdk-status", refresh);
      window.removeEventListener("ets-consent-changed", refresh);
    };
  }, []);

  function submit(event) {
    event.preventDefault();
    if (!selected.length) {
      setError("Danışmanlık talebin için en az bir otel seç.");
      return;
    }
    if (!isTrackingReady()) {
      setError("Talebi kaydetmek için Meiro bağlantısı hazır olmalı.");
      return;
    }
    const ids = [...selected].sort();
    const names = ids.map(
      (id) => bodrumHotels.find((hotel) => hotel.id === id).name,
    );
    const key = JSON.stringify([ids, priority, email]);
    const previous = requests.current[key];
    setError("");
    if (previous) {
      setReceipt(previous);
      return;
    }
    const request = { id: crypto.randomUUID(), ids, names, email };
    track("generate_lead", {
      event_id: request.id,
      lead_id: request.id,
      lead_source: formId,
      lead_type: "bodrum_advisor_request",
      event_category: "travel_advisor",
      destination: "Bodrum",
      otel_city: "Bodrum",
      item_category: "hotel",
      shortlist_ids: ids.join(","),
      hotel_1: names[0],
      hotel_2: names[1] || null,
      hotel_3: names[2] || null,
      travel_priority: priority,
      shortlist_email_requested: email,
      synthetic: true,
    });
    requests.current[key] = request;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(requests.current));
    } catch {
      /* Session memory still prevents repeat submission. */
    }
    setReceipt(request);
  }

  function changeSelection(id, checked) {
    setError("");
    setSelected((current) =>
      checked
        ? [...current, id].slice(0, 3)
        : current.filter((value) => value !== id),
    );
  }

  return (
    <section className="advisor-card" aria-labelledby="bodrum-advisor-heading">
      <div className="advisor-intro">
        <div>
          <p className="advisor-label">ETS seyahat danışmanlığı</p>
          <h2 id="bodrum-advisor-heading">
            Bodrum seçeneklerini birlikte daraltalım
          </h2>
          <p>
            En fazla üç otel seç ve tatil planın için bir demo danışmanlık
            talebi oluştur.
          </p>
          <button
            type="button"
            className="primary"
            aria-expanded={open}
            aria-controls={formId}
            onClick={() => setOpen(!open)}
          >
            {open ? "Listeyi gizle" : "Bodrum listemi oluştur"}
          </button>
        </div>
        <img src={asset("region-bodrum.webp")} alt="" loading="lazy" />
      </div>
      {open && (
        <div id={formId} className="advisor-content">
          {receipt ? (
            <div>
              <p role="status">
                <strong>Demo danışmanlık talebin kaydedildi.</strong> Gerçek
                arama veya e-posta gönderimi yapılmaz.
              </p>
              <p className="advisor-reference">
                Talep no: <code>{receipt.id}</code>
              </p>
              <ul className="advisor-receipt-list">
                {receipt.names.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
              {receipt.email && (
                <button
                  type="button"
                  className="text-link"
                  onClick={() => setPreview(!preview)}
                  aria-expanded={preview}
                >
                  {preview
                    ? "E-posta önizlemesini kapat"
                    : "Bodrum listesi e-postasını önizle"}
                </button>
              )}
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  setReceipt(null);
                  setPreview(false);
                }}
              >
                Listemi düzenle
              </button>
              {preview && (
                <iframe
                  className="advisor-email-preview"
                  title="Bodrum listesi e-posta önizlemesi"
                  sandbox="allow-popups"
                  srcDoc={advisorEmailHTML({
                    hotels: receipt.names,
                    href: `${location.origin}${bodrumShortlistURL(receipt.ids)}`,
                    origin: location.origin,
                  })}
                />
              )}
            </div>
          ) : (
            <form onSubmit={submit}>
              <fieldset>
                <legend>
                  Otel listen <span>{selected.length}/3</span>
                </legend>
                <div className="advisor-hotel-grid">
                  {choices.map((hotel) => (
                    <label key={hotel.id}>
                      <input
                        type="checkbox"
                        checked={selected.includes(hotel.id)}
                        disabled={
                          selected.length === 3 && !selected.includes(hotel.id)
                        }
                        onChange={(event) =>
                          changeSelection(hotel.id, event.target.checked)
                        }
                      />
                      <span>{hotel.name}</span>
                    </label>
                  ))}
                </div>
                {!choices.length && (
                  <p>
                    Liste oluşturmak için Bodrum otel filtrelerini değiştir.
                  </p>
                )}
              </fieldset>
              <label className="advisor-priority">
                Tatil önceliğin
                <select
                  value={priority}
                  onChange={(event) => setPriority(event.target.value)}
                >
                  {priorities.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="advisor-opt-in">
                <input
                  type="checkbox"
                  checked={email}
                  onChange={(event) => setEmail(event.target.checked)}
                />
                Bodrum listem için demo e-posta önizlemesi istiyorum.
              </label>
              <p className="demo-note">
                Bu form demo içindir. İletişim bilgisi alınmaz ve ETS
                danışmanına gerçek talep gönderilmez.
              </p>
              {!ready && (
                <p className="advisor-settings">
                  {readConsent() === "granted" ? (
                    "Meiro bağlantısı henüz hazır değil."
                  ) : (
                    <>
                      Demo talebini kaydetmek için analiz çerezlerine izin ver.{" "}
                      <button
                        className="text-link"
                        type="button"
                        onClick={openCookieSettings}
                      >
                        Çerez ayarları
                      </button>
                    </>
                  )}
                </p>
              )}
              {error && <p role="alert">{error}</p>}
              <button
                type="submit"
                className="primary"
                disabled={!ready || !choices.length}
              >
                Demo danışmanlık talebi oluştur
              </button>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
