// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
import { h } from "preact";

// Native navigation lets the server own validation, rate limits and confirmation.
export function AccessRequest() {
  return h(
    "details",
    null,
    h("summary", null, "Request Live TV access"),
    h(
      "p",
      null,
      "Requests are reviewed by the owner. If your Nuvio sign-in address differs from your contact email, include both."
    ),
    h(
      "form",
      { action: "/request-access", method: "post", encType: "application/x-www-form-urlencoded" },
      h(
        "label",
        null,
        "Name",
        h("input", { name: "name", required: true, maxLength: 100, autoComplete: "name" })
      ),
      h(
        "label",
        null,
        "Contact email",
        h("input", {
          name: "contactEmail",
          type: "email",
          required: true,
          maxLength: 200,
          autoComplete: "email"
        })
      ),
      h(
        "label",
        null,
        "Nuvio account email (optional)",
        h("input", { name: "nuvioEmail", type: "email", maxLength: 200, autoComplete: "off" })
      ),
      h(
        "label",
        null,
        "Note (optional)",
        h("textarea", { name: "note", maxLength: 1000, rows: 3 })
      ),
      h(
        "div",
        { hidden: true },
        h("input", { name: "website", tabIndex: -1, autoComplete: "off" })
      ),
      h("button", { type: "submit" }, "Send request")
    )
  );
}
