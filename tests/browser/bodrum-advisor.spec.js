import { expect, test } from "@playwright/test";

const resultsPath = "/oteller?destination=Bodrum";

test.beforeEach(async ({ context }) => {
  await context.route("https://ets-demo.eu1.pipes.meiro.io/**", (route) => {
    if (new URL(route.request().url()).pathname === "/mpt.js") {
      return route.fulfill({
        contentType: "text/javascript",
        body: "window.mpt = function () {};",
      });
    }
    return route.fulfill({ contentType: "application/json", body: "{}" });
  });
});

test("Bodrum advisor request emits one lead and previews the selected shortlist", async ({
  page,
}) => {
  await page.goto(resultsPath);
  await page
    .getByRole("button", { name: "Tümünü Kabul Et", exact: true })
    .click();
  const banner = page.getByRole("region", {
    name: "Bodrum seçeneklerini birlikte daraltalım",
  });
  await banner.getByRole("button", { name: "Bodrum listemi oluştur" }).click();
  const submit = banner.getByRole("button", {
    name: "Demo danışmanlık talebi oluştur",
  });
  await submit.click();
  await expect(banner.getByRole("alert")).toContainText("en az bir otel");
  await banner.getByRole("checkbox", { name: /Agaya Bodrum/ }).check();
  await banner
    .getByRole("checkbox", { name: /Sarpedor Boutique Hotel/ })
    .check();
  await banner.getByLabel("Tatil önceliğin").selectOption("Sahil");
  await banner
    .getByRole("checkbox", { name: /demo e-posta önizlemesi/ })
    .check();
  await submit.click();
  await expect(banner.getByRole("status")).toContainText(
    "Demo danışmanlık talebin kaydedildi.",
  );
  await banner
    .getByRole("button", { name: "Bodrum listesi e-postasını önizle" })
    .click();
  const message = page.frameLocator(
    'iframe[title="Bodrum listesi e-posta önizlemesi"]',
  );
  await expect(
    message.getByRole("heading", { name: "Bodrum otel listen hazır" }),
  ).toBeVisible();
  await expect(message.getByText(/Agaya Bodrum/)).toBeVisible();
  const link = await message
    .getByRole("link", { name: "Bodrum listemi aç" })
    .getAttribute("href");
  expect(new URL(link).searchParams.get("shortlist").split(",")).toEqual([
    "agaya-bodrum",
    "sarpedor-boutique-hotel",
  ]);
  await banner.getByRole("button", { name: "Listemi düzenle" }).click();
  await submit.click();
  await expect(banner.getByRole("status")).toBeVisible();
  const events = await page.evaluate(() =>
    (window.__etsEvents || []).filter(({ name }) => name === "generate_lead"),
  );
  expect(events).toHaveLength(1);
  expect(events[0].payload).toMatchObject({
    lead_type: "bodrum_advisor_request",
    lead_source: "ets-bodrum-advisor",
    destination: "Bodrum",
    shortlist_ids: "agaya-bodrum,sarpedor-boutique-hotel",
    travel_priority: "Sahil",
    shortlist_email_requested: true,
    synthetic: true,
  });
  expect(events[0].payload.lead_id).toBe(events[0].payload.event_id);
  expect(events[0].payload).not.toHaveProperty("email");
  await page.goto(link);
  await expect(
    banner.getByRole("checkbox", { name: /Agaya Bodrum/ }),
  ).toBeChecked();
  await expect(
    banner.getByRole("checkbox", { name: /Sarpedor Boutique Hotel/ }),
  ).toBeChecked();
});

test("the inline shortlist is scoped to Bodrum and submission requires analytics consent", async ({
  page,
}) => {
  await page.goto(resultsPath);
  await page
    .getByRole("button", { name: "Sadece Gerekli", exact: true })
    .click();
  await page.getByRole("button", { name: "Bodrum listemi oluştur" }).click();
  await expect(
    page.getByRole("button", { name: "Demo danışmanlık talebi oluştur" }),
  ).toBeDisabled();
  await page.goto("/oteller?destination=Antalya");
  await expect(
    page.getByRole("heading", {
      name: "Bodrum seçeneklerini birlikte daraltalım",
    }),
  ).toHaveCount(0);
});
