import { describe, expect, it } from "vitest";

import ru from "../messages/ru.json";
import uz from "../messages/uz.json";
import { ApiError } from "./api";
import { passwordErrorText, withPasswordErrors } from "./passwordErrors";

describe("password error text", () => {
  it("translates every rule with its parameter", () => {
    const text = passwordErrorText(["password_too_short:8", "password_entirely_numeric"], uz.passwordErrors);
    expect(text).toContain("8");
    expect(text).not.toContain("password_");
    expect(passwordErrorText(["password_too_similar:username"], ru.passwordErrors)).toContain(ru.passwordErrors.fields.username);
  });
  it("shows unknown text as it came", () => {
    expect(passwordErrorText(["Some new rule."], uz.passwordErrors)).toBe("Some new rule.");
  });
  it("replaces only the password fields of a form's errors", () => {
    const err = new ApiError(400, { new_password: ["password_too_common"], name: ["x"] });
    const out = withPasswordErrors({ new_password: "password_too_common", name: "x" }, err, ["new_password", "old_password"], uz.passwordErrors);
    expect(out.new_password).toBe(uz.passwordErrors.rules.password_too_common);
    expect(out.name).toBe("x");
    expect(out).not.toHaveProperty("old_password");
  });
  it("has every backend code in both languages", () => {
    for (const texts of [uz.passwordErrors, ru.passwordErrors]) {
      for (const code of ["password_too_short", "password_too_common", "password_entirely_numeric", "password_too_similar", "password_required", "wrong_old_password"]) {
        expect(texts.rules).toHaveProperty(code);
      }
      for (const field of ["username", "first_name", "last_name", "email", "other"]) expect(texts.fields).toHaveProperty(field);
    }
  });
});
