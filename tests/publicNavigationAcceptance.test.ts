import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { focusPublicFragment } from "../src/lib/navigationFocus";

test("public anchor focuses and scrolls to the actual destination", () => {
  const calls: string[] = [];
  const target = {
    hasAttribute: () => false,
    tabIndex: 0,
    focus: () => calls.push("focus"),
    scrollIntoView: () => calls.push("scroll"),
  };
  const original = globalThis.document;
  Object.defineProperty(globalThis, "document", { configurable: true, value: { getElementById: (id: string) => id === "contribute-to-insights" ? target : null } });
  try {
    assert.equal(focusPublicFragment("#contribute-to-insights"), true);
    assert.equal(target.tabIndex, -1);
    assert.deepEqual(calls, ["focus", "scroll"]);
    assert.equal(focusPublicFragment("#missing"), false);
    assert.equal(focusPublicFragment("#key=private"), false);
  } finally {
    Object.defineProperty(globalThis, "document", { configurable: true, value: original });
  }
});
test("direct planner route stays guarded by staging hostname", () => {
  const routing = readFileSync("public/.htaccess", "utf8");
  assert.ok(routing.includes("RewriteCond %{HTTP_HOST} ^staging[.]mediacollective[.]events$ [NC]\nRewriteRule ^eventhub/planner/?$ /eventhub/index.html [END,NC]"));
});
