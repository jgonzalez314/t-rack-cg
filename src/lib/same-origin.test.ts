import { describe, expect, it } from "vitest";
import { isSameOrigin } from "./same-origin";

const h = (init: Record<string, string>) => new Headers(init);

describe("isSameOrigin", () => {
  it("lets requests with no Origin through", () => {
    expect(isSameOrigin(h({ host: "app.example.com" }))).toBe(true);
  });

  it("allows this site", () => {
    expect(
      isSameOrigin(
        h({ origin: "https://app.example.com", host: "app.example.com" }),
      ),
    ).toBe(true);
    expect(
      isSameOrigin(
        h({ origin: "http://localhost:3000", host: "localhost:3000" }),
      ),
    ).toBe(true);
  });

  it("uses the forwarded host behind a proxy", () => {
    expect(
      isSameOrigin(
        h({
          origin: "https://app.example.com",
          host: "internal:8080",
          "x-forwarded-host": "app.example.com",
        }),
      ),
    ).toBe(true);
  });

  it("refuses other sites", () => {
    expect(
      isSameOrigin(
        h({ origin: "https://evil.example", host: "app.example.com" }),
      ),
    ).toBe(false);
    expect(
      isSameOrigin(
        h({
          origin: "https://app.example.com.evil.example",
          host: "app.example.com",
        }),
      ),
    ).toBe(false);
  });

  it("refuses a null or broken Origin", () => {
    expect(isSameOrigin(h({ origin: "null", host: "app.example.com" }))).toBe(
      false,
    );
    expect(isSameOrigin(h({ origin: "https://app.example.com" }))).toBe(false);
  });
});
