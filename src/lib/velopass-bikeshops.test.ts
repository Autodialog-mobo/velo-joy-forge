import { describe, it, expect } from "vitest";
import { interpretCreateBikeShopResponse, isValidLocation, velopassCountry, velopassLanguageCode } from "./velopass-bikeshops";

describe("supported Velopass locales", () => {
  it.each(["BE", "DE", "AT", "CH"])("uses de-de for German in %s", (country) => {
    expect(velopassLanguageCode("DE", country)).toBe("de-de");
  });
  it.each(["BE", "US", "GB"])("uses en-gb for English in %s", (country) => {
    expect(velopassLanguageCode("en", country)).toBe("en-gb");
  });
  it.each(["BE", "ES"])("uses es-es for Spanish in %s", (country) => {
    expect(velopassLanguageCode("es", country)).toBe("es-es");
  });
  it("keeps Belgian Dutch and French locales", () => {
    expect(velopassLanguageCode("nl", "België")).toBe("nl-be");
    expect(velopassLanguageCode("fr", "BE")).toBe("fr-be");
  });
  it.each(["NL", "FR", "LU"])("uses nl-nl and fr-fr outside Belgium (%s)", (country) => {
    expect(velopassLanguageCode("nl", country)).toBe("nl-nl");
    expect(velopassLanguageCode("fr", country)).toBe("fr-fr");
  });
  it("normalizes locale input and falls back to supported Dutch", () => {
    expect(velopassLanguageCode(" de-BE ", "BE")).toBe("de-de");
    expect(velopassLanguageCode(null, "BE")).toBe("nl-be");
    expect(velopassLanguageCode("unknown", "DE")).toBe("nl-nl");
  });
});

describe("bike-shops push rules", () => {
  it("blocks a (0, 0) or missing location", () => {
    expect(isValidLocation({ lat: 0, lng: 0 })).toBe(false);
    expect(isValidLocation(null)).toBe(false);
    expect(isValidLocation({ lat: 51.2, lng: 3.22 })).toBe(true);
  });
  it("201 stores organisationId, publicId and proUserId", () => {
    expect(interpretCreateBikeShopResponse(201, { organisationId: "o1", publicId: "shop1", proUserId: "u1" }))
      .toEqual({ kind: "created", organisationId: "o1", publicId: "shop1", proUserId: "u1" });
  });
  it("409 organisation conflict reuses the existing ids", () => {
    const r = interpretCreateBikeShopResponse(409, { conflicts: [{ code: "bike-shops/vat-number-taken", organisationId: "o9", organisationPublicId: "p9" }] });
    expect(r).toMatchObject({ kind: "conflict", organisationId: "o9", organisationPublicId: "p9", userEmailTaken: false });
  });
  it("409 user-email-taken means the user exists", () => {
    const r = interpretCreateBikeShopResponse(409, { conflicts: [{ code: "bike-shops/user-email-taken" }] });
    expect(r).toMatchObject({ kind: "conflict", userEmailTaken: true, organisationId: null });
  });
  it("400 is a validation error", () => {
    expect(interpretCreateBikeShopResponse(400, { errors: { Lat: ["required"] } }).kind).toBe("validation");
  });
  it("country stays ISO code or maps to ISO", () => {
    expect(velopassCountry("be")).toBe("BE");
    expect(velopassCountry("België")).toBe("BE");
  });
});
