import { expect, test, type Page } from "@playwright/test";

import en from "../messages/en.json";

import { expectNoHorizontalScroll, signUpFresh } from "./helpers/auth";

test.use({ locale: "en-US" });

const k = en.Kit;
const s = en.Settings;

async function addItem(page: Page, kind: string, name: string, notes = "") {
  const form = page.getByTestId("kit-add");
  await form.getByLabel(k.kindLabel).selectOption({ label: kind });
  await form.getByLabel(k.nameLabel).fill(name);
  await form.getByLabel(k.notesLabel).fill(notes);
  await form.getByRole("button", { name: k.add }).click();
}

test("a photographer fills in their kit: add, refuse a duplicate, edit, put away and bring back", async ({ page }) => {
  await signUpFresh(page);
  await page.goto("/dashboard/settings");
  await expect(page.getByTestId("kit-count")).toHaveText("Empty so far");
  await page.getByRole("link", { name: s.kitOpen }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(k.title);

  // The name field suggests catalogue items for the chosen kind.
  await expect(page.locator('datalist option[value="Canon RF 85mm F1.2L USM"]')).toHaveCount(1);
  await page.getByTestId("kit-add").getByLabel(k.kindLabel).selectOption({ label: k.kinds.OTHER });
  await expect(page.locator(`datalist option[value="${en.GearCatalog.tripod}"]`)).toHaveCount(1);

  await addItem(page, k.kinds.LENS, "Canon RF 85mm F1.2L USM", "Hood in the bag");
  await addItem(page, k.kinds.OTHER, en.GearCatalog.tripod);
  const items = page.getByTestId("kit-item");
  await expect(items).toHaveCount(2);
  await expect(page.getByRole("heading", { name: `${k.kindsPlural.LENS} · 1` })).toBeVisible();
  // An item already in the kit is no longer suggested.
  await page.getByTestId("kit-add").getByLabel(k.kindLabel).selectOption({ label: k.kinds.LENS });
  await expect(page.locator('datalist option[value="Canon RF 85mm F1.2L USM"]')).toHaveCount(0);

  // The same name and kind again, typed differently, is refused.
  await addItem(page, k.kinds.LENS, "  canon rf 85mm   F1.2L USM ");
  await expect(page.getByRole("alert").filter({ hasText: k.errors.duplicate })).toBeVisible();
  await expect(items).toHaveCount(2);

  // Edit the note in place.
  await page.getByRole("button", { name: k.edit.replace("{name}", "Canon RF 85mm F1.2L USM") }).click();
  const edit = page.getByTestId("kit-edit");
  await edit.getByLabel(k.notesLabel).fill("Needs the EF adapter? No.");
  await edit.getByRole("button", { name: k.save }).click();
  await expect(items.filter({ hasText: "Canon RF 85mm" })).toContainText("Needs the EF adapter? No.");
  await expectNoHorizontalScroll(page);

  // Put the tripod away and bring it back; the settings card counts only what is in use.
  await page.getByRole("button", { name: k.archive.replace("{name}", en.GearCatalog.tripod) }).click();
  await expect(items).toHaveCount(1);
  await page.getByText("1 item put away").click();
  await expect(page.getByTestId("kit-archived")).toHaveCount(1);

  await page.goto("/dashboard/settings");
  await expect(page.getByTestId("kit-count")).toHaveText("1 item");

  await page.goto("/dashboard/settings/kit");
  await page.getByText("1 item put away").click();
  await page.getByTestId("kit-archived").getByRole("button", { name: k.restore }).click();
  await expect(items).toHaveCount(2);
  await expect(page.getByTestId("kit-archived")).toHaveCount(0);
});

test("another photographer does not see someone else's kit", async ({ page, browser }) => {
  await signUpFresh(page);
  await page.goto("/dashboard/settings/kit");
  await addItem(page, k.kinds.CAMERA, "Canon EOS R6 Mark II");
  await expect(page.getByTestId("kit-item")).toHaveCount(1);

  const other = await browser.newContext({ locale: "en-US" });
  const otherPage = await other.newPage();
  await signUpFresh(otherPage);
  await otherPage.goto("/dashboard/settings/kit");
  await expect(otherPage.getByText(k.empty)).toBeVisible();
  await expect(otherPage.getByTestId("kit-item")).toHaveCount(0);
  await other.close();
});
