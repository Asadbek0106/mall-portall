import { describe, expect, it } from "vitest";

import ru from "../messages/ru.json";
import uz from "../messages/uz.json";
import { ApiError } from "./api";
import { authErrorText } from "./authErrors";

const t = uz.auth.errors;

describe("login error text", () => {
  it("names the reason the backend gave", () => {
    expect(authErrorText(new ApiError(400, { code: "wrong_password" }), t)).toBe(t.failures.wrong_password);
    expect(authErrorText(new ApiError(400, { code: "unknown_user" }), t)).toBe(t.failures.unknown_user);
    expect(authErrorText(new ApiError(400, { code: "wrong_code" }), t)).toBe(t.failures.wrong_code);
  });
  it("tells a database problem apart from a wrong password", () => {
    expect(authErrorText(new ApiError(503, { code: "database_unavailable" }), t)).toBe(t.database);
    expect(authErrorText(new ApiError(500, {}), t)).toBe(t.server);
    expect(authErrorText(new TypeError("Failed to fetch"), t)).toBe(t.network);
  });
  it("reads limits and CSRF from the status", () => {
    expect(authErrorText(new ApiError(429, {}), t)).toBe(t.tooMany);
    expect(authErrorText(new ApiError(403, {}), t)).toBe(t.csrf);
    expect(authErrorText(new ApiError(400, { code: "something_new" }), t)).toBe(t.unknown);
  });
  it("has a text for every backend code in both languages", () => {
    const codes = ["unknown_user", "wrong_password", "inactive", "no_panel_access", "wrong_code"];
    for (const texts of [uz.auth.errors, ru.auth.errors]) {
      for (const code of codes) expect(texts.failures).toHaveProperty(code);
      for (const key of ["tooMany", "csrf", "database", "server", "network", "unknown"]) expect(texts).toHaveProperty(key);
    }
  });
});
