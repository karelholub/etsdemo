import { offerKey, watchURL } from "./model.js";

export const bodrumPushOffer = {
  id: "bodrum-agaya-2027-06",
  hotel_id: "agaya-bodrum",
  trip: {
    destination: "Bodrum",
    start: "2027-06-14",
    end: "2027-06-21",
    adults: 2,
    children: 0,
    board: "Ultra Her Şey Dahil",
    room: "Standart Oda",
    travelType: "Sadece Otel",
    departure: "İstanbul",
  },
  threshold: 100000,
  initialPrice: 120000,
  alertPrice: 95000,
};

const hotel = { id: bodrumPushOffer.hotel_id };
export const bodrumPushURL = watchURL(bodrumPushOffer);
export const isBodrumPushOffer = (watch) =>
  watch?.hotel_id === hotel.id &&
  !!watch.trip &&
  offerKey(hotel, watch.trip) === offerKey(hotel, bodrumPushOffer.trip);
