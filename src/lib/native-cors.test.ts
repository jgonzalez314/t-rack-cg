import { describe, expect, it } from "vitest";
import { bearerToken, corsHeaders } from "./native-cors";

const h = (init: Record<string, string>) => new Headers(init);

describe("corsHeaders", () => {
  it("allows the iPhone app", () => {
    const out = corsHeaders(h({ origin: "capacitor://localhost" }));
    expect(out["Access-Control-Allow-Origin"]).toBe("capacitor://localhost");
    expect(out["Access-Control-Allow-Headers"]).toContain("Authorization");
  });

  it("never allows cookies to go along", () => {
    const out = corsHeaders(h({ origin: "capacitor://localhost" }));
    expect(out["Access-Control-Allow-Credentials"]).toBeUndefined();
  });

  it("adds nothing for other sites or same-site requests", () => {
    expect(corsHeaders(h({ origin: "https://evil.example" }))).toEqual({});
    expect(corsHeaders(h({ origin: "http://localhost" }))).toEqual({});
    expect(corsHeaders(h({}))).toEqual({});
  });
});

describe("bearerToken", () => {
  it("reads the token", () => {
    expect(bearerToken(h({ authorization: "Bearer abc.def" }))).toBe("abc.def");
    expect(bearerToken(h({ authorization: "bearer xyz" }))).toBe("xyz");
  });

  it("ignores anything else", () => {
    expect(bearerToken(h({}))).toBeNull();
    expect(bearerToken(h({ authorization: "Basic abc" }))).toBeNull();
    expect(bearerToken(h({ authorization: "Bearer " }))).toBeNull();
  });
});
