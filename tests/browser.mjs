import { chromium } from "playwright";
import assert from "node:assert/strict";
import { server } from "../server.mjs";
import { once } from "node:events";
import { AxeBuilder } from "@axe-core/playwright";
server.listen(0, "127.0.0.1");
await once(server, "listening");
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
const widths = [320, 390, 768, 1024, 1440];
let axe = 0;
try {
  for (const width of widths) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
      hasTouch: width <= 768,
      isMobile: width <= 768,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://127.0.0.1:" + server.address().port);
    await page.getByText("Create Manifest").waitFor();
    await page.evaluate(() => document.fonts.ready);
    if (process.env.SNAP)
      await page.screenshot({ path: "../../work/" + width + ".png" });
    const results = await new AxeBuilder({ page }).analyze();
    axe += results.violations.length;
    assert.equal(
      results.violations.length,
      0,
      JSON.stringify(results.violations.map((x) => x.id)),
    );
    console.log(
      "Axe",
      width,
      results.violations.map((x) => x.id),
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    const active = page.locator(".cards > a");
    const planned = page.locator(".planned article");
    assert.deepEqual(await active.locator("h3").allTextContents(), [
      "Merchant Manifest Studio",
      "Manifest Validator",
      "Readiness Scanner",
      "Signature Lab",
      "E-Commerce Integrations",
      "Agent Preview",
      "Autheo Network Lab",
      "Developer Docs",
    ]);
    assert.equal(await planned.count(), 7);
    assert.deepEqual(await planned.locator("h3").allTextContents(), [
      "Agent Identity & KYA",
      "Cross-Protocol Router",
      "MCP Integration",
      "Merchant Trust Registry",
      "Mission Compliance Reporting",
      "Shopify Integration",
      "Automated Manifest Sync",
    ]);
    assert.deepEqual(
      await planned.locator(".soon").allTextContents(),
      Array(7).fill("SØØN"),
    );
    assert.equal(
      await planned.locator("a,button,[tabindex],[role=button]").count(),
      0,
    );
    await planned.first().click();
    assert.equal(new URL(page.url()).hash, "");
    await page.locator(".planned a").click();
    await page.locator(".roadmapArt img").waitFor();
    await page.locator(".roadmapArt img").evaluate((img) => img.decode());
    assert.equal(
      await page.locator(".roadmapArt img").evaluate((img) => img.naturalWidth),
      1280,
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    if (width <= 760) assert.ok(await page.locator(".phases").isVisible());
    await page.goto("http://127.0.0.1:" + server.address().port + "/#home");
    for (const selector of ["header", "footer"]) {
      assert.equal(
        await page.locator(selector + " a.github").getAttribute("href"),
        "https://github.com/alphapars/theonic",
      );
    }
    if (width <= 768)
      await page.getByRole("button", { name: "Toggle navigation" }).click();
    await page.locator('header a[href="#security"]').click();
    await page.getByText("How THEONIC handles your data").waitFor();
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    await page.goto("http://127.0.0.1:" + server.address().port + "/#home");
    await page.getByText("Create Manifest").click();
    await page.getByText("Load example").click();
    await page.getByText("Identity", { exact: true }).waitFor();
    assert.equal(await page.getByText("IDentity", { exact: true }).count(), 0);
    await page.getByRole("button", { name: "JSON", exact: true }).click();
    const input = page.getByRole("textbox", { name: "Manifest JSON" });
    const original = await input.inputValue();
    const doc = JSON.parse(original);
    doc.identity.displayName = "<img src=x onerror=window.bad=true>";
    await input.fill(JSON.stringify(doc));
    await page.getByText("Valid manifest").waitFor();
    await input.fill("{");
    assert.equal(await page.getByText("Download manifest").count(), 0);
    await input.fill(JSON.stringify(doc));
    await page.getByText("Valid manifest").waitFor();
    await page.getByRole("link", { name: "Dashboard", exact: true }).click();
    await page.getByText(doc.identity.displayName, { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => window.bad), undefined);
    await page.getByText("Edit manifest").click();
    await input.fill(original);
    await page.getByText("Valid manifest").waitFor();
    await page.getByText("Validate", { exact: true }).click();
    await page.getByText("Valid manifest").waitFor();
    await page.getByRole("link", { name: "Dashboard", exact: true }).click();
    await planned.first().waitFor();
    assert.equal(await planned.count(), 7);
    await page.getByText("Sign", { exact: true }).click();
    await page.getByText("Sign manifest").click();
    await page.getByText("Verify signature").click();
    await page.getByText("Signature verified.").waitFor();
    await page.getByText("Extract manifest").click();
    await page.getByRole("link", { name: "Dashboard", exact: true }).click();
    await page.getByText("Agent Preview").click();
    await page.getByText("Allowed by declared rules").waitFor();
    await page
      .getByRole("combobox", { name: /Action/ })
      .selectOption("checkout");
    await page.getByText("Access restricted").waitFor();
    assert.deepEqual(errors, []);
    console.log("Passed", width);
    await page.close();
  }
  console.log(JSON.stringify({ widths, axe, browser: browser.version() }));
} finally {
  await browser.close();
  server.close();
}
