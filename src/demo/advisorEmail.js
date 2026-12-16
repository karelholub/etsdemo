import { escapeHTML } from "./content.js";

export const advisorEmailSubject = "Bodrum otel listen hazır";
export const advisorEmailPreheader =
  "Seçtiğin otellere yeniden göz at ve Bodrum planına devam et.";

export function bodrumShortlistURL(ids) {
  return `/oteller?${new URLSearchParams({ destination: "Bodrum", shortlist: ids.join(",") })}`;
}

export function advisorEmailHTML({
  hotels = [],
  href,
  meiro = false,
  origin = "https://etsdemo.netlify.app",
} = {}) {
  const definition = 'attributes["ets_demo_bodrum_advisor_lead"][0]';
  const row = (name) =>
    `<tr><td style="padding:12px 14px;border-bottom:1px solid #dce8f8;color:#000929;font-size:15px;line-height:1.45">${name}</td></tr>`;
  const rows = meiro
    ? [1, 2, 3]
        .map((number) => {
          const hotel = `hotel_${number}`;
          return `{% assign ${hotel} = context.entryEvent.payload.${hotel} | default: ${definition}["${hotel}"][0] %}{% if ${hotel} != blank %}${row(`{{ ${hotel} | escape }}`)}{% endif %}`;
        })
        .join("")
    : hotels.map((hotel) => row(escapeHTML(hotel))).join("");
  const link = meiro
    ? `${origin}/oteller?destination=Bodrum&amp;shortlist={{ context.entryEvent.payload.shortlist_ids | default: ${definition}["shortlist_ids"][0] | url_encode }}`
    : escapeHTML(href || `${origin}/oteller?destination=Bodrum`);

  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${advisorEmailSubject}</title></head>
<body style="margin:0;background:#edf4fc;color:#000929;font-family:Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${advisorEmailPreheader}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#edf4fc"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#fff;border-radius:14px;overflow:hidden">
<tr><td style="padding:20px 24px"><img src="${origin}/assets/ets-logo.svg" width="138" alt="etstur" style="display:block;width:138px;max-width:100%;height:auto"></td></tr>
<tr><td><img src="${origin}/assets/region-bodrum.webp" width="600" alt="Bodrum sahili" style="display:block;width:100%;height:auto"></td></tr>
<tr><td style="padding:25px 24px 8px"><p style="margin:0 0 8px;color:#064cb8;font-size:12px;font-weight:bold;letter-spacing:1px">BODRUM TATİL PLANI</p>
<h1 style="margin:0 0 12px;font-size:28px;line-height:1.15">${advisorEmailSubject}</h1>
<p style="font-size:15px;line-height:1.6;margin:0 0 14px;color:#344a6a">Danışmanlık talebinde seçtiğin otelleri bir araya getirdik. Listeni açıp seçeneklerini tekrar inceleyebilirsin.</p>
${rows ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef5ff">${rows}</table>` : ""}
<p style="margin:20px 0"><a href="${link}" target="_blank" rel="noopener" style="display:inline-block;padding:13px 20px;background:#064cb8;color:white;border-radius:7px;text-decoration:none;font-weight:bold">Bodrum listemi aç</a></p>
<p style="font-size:12px;line-height:1.6;color:#4f6381">Demo e-postası. Fiyat veya müsaitlik taahhüdü içermez.</p></td></tr>
<tr><td style="padding:13px 24px;background:#000929;color:#fff;font-size:12px">${meiro ? '<a href="{{ unsubscribe.confirm_url }}" style="color:#fff">Abonelikten ayrıl</a>' : "İletişim tercihleri · Demo önizlemesi"}</td></tr>
</table></td></tr></table></body></html>`;
}
