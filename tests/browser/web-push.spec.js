import { test, expect } from "@playwright/test";
import {
  bodrumPushOffer,
  bodrumPushURL,
} from "../../src/demo/bodrumPushOffer.js";

test("an opted-in Bodrum push opens the exact priced offer in a new tab", async ({
  page,
  context,
  baseURL,
}) => {
  await context.route("https://ets-demo.eu1.pipes.meiro.io/**", (route) => {
    if (new URL(route.request().url()).pathname === "/mpt.js") {
      return route.fulfill({
        contentType: "text/javascript",
        body: `
        window.demoPushCalls = [];
        window.mpt = function (command, key, callback) {
          if (command === 'get') callback('test-browser');
          if (command === 'webPush') {
            window.demoPushCalls.push(key);
            return Promise.resolve(key === 'subscribe' ? 'subscribed' : 'unsubscribed');
          }
        };
      `,
      });
    }
    return route.fulfill({ contentType: "application/json", body: "{}" });
  });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Tümünü Kabul Et", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Meiro · Demo Studio", exact: true })
    .click();
  await page.getByRole("button", { name: "Seed explicit price watch" }).click();
  await page.getByRole("link", { name: "Open exact Bodrum offer" }).click();
  await expect(page.locator(".booking-summary")).toContainText("120.000 TL");
  const subscribe = page.getByRole("button", {
    name: "Fiyat düşünce tarayıcımda bildir",
  });
  await expect(subscribe).toBeEnabled();
  expect(await page.evaluate(() => window.demoPushCalls)).toEqual([]);
  await subscribe.click();
  await expect(
    page.getByRole("status").filter({ hasText: "tarayıcı bildirimleri etkin" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Meiro · Demo Studio", exact: true })
    .click();
  const drop = page.getByRole("button", {
    name: "Simulate price drop to 95.000 TL",
  });
  await drop.click();
  await expect(drop).toBeDisabled();
  const snapshots = await page.evaluate(() =>
    window.__etsEvents.filter((item) => item.name === "ets_demo_state"),
  );
  expect(snapshots.at(-1).payload).toMatchObject({
    action: "price_changed",
    watch_hotel_id: bodrumPushOffer.hotel_id,
    watch_push_offer: bodrumPushOffer.id,
    watch_price: bodrumPushOffer.alertPrice,
  });

  const landing = await context.newPage();
  await landing.goto(new URL(bodrumPushURL, baseURL).href);
  await expect(
    landing.getByRole("heading", { name: /Agaya Bodrum/, level: 1 }),
  ).toBeVisible();
  await expect(landing.locator(".booking-summary")).toContainText("95.000 TL");
  await expect(
    landing.getByRole("button", { name: /Rezervasyona Devam Et/ }),
  ).toBeVisible();
  expect(new URL(landing.url()).searchParams.get("start")).toBe(
    bodrumPushOffer.trip.start,
  );
  expect(new URL(landing.url()).searchParams.get("end")).toBe(
    bodrumPushOffer.trip.end,
  );

  await landing
    .getByRole("button", { name: "Tarayıcı bildirimlerini kapat" })
    .click();
  await expect(
    landing.getByText("Tarayıcı bildirimleri kapatıldı."),
  ).toBeVisible();
  expect(await landing.evaluate(() => window.demoPushCalls)).toEqual([
    "unsubscribe",
  ]);
  const anotherStay = new URL(landing.url());
  anotherStay.searchParams.set("departure", "Ankara");
  await landing.goto(anotherStay.href);
  await expect(landing.locator(".booking-summary")).not.toContainText(
    "95.000 TL",
  );
});
