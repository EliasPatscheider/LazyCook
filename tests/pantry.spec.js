import { test, expect } from "@playwright/test";

test("mobile pantry, multi-add, recommendations and navigation", async ({page}) => {
  const recipe = {id: 1, name: "Rührei", minutes: 8, ingredients: "2 Eier\nButter", steps: "Braten"};
  await page.route("**/__recipes", route => {
    const {op, items = []} = route.request().postDataJSON();
    const missing = ["Eier", "Butter"].filter(s => !items.includes(s));
    const rows = missing.length === 2 ? [] : [{...recipe, total: 2, missing}];
    const replies = {
      status: 2, init: null, list: {rows: [recipe], count: 1, total: 1, favorites: 0},
      detail: recipe, suggest: {rows, count: rows.length, ideas: missing}
    };
    return route.fulfill({json: {Ok: replies[op]}});
  });
  const button = name => page.getByRole("button",{name, exact: true});
  await page.goto("/");
  await page.getByRole("searchbox").fill("Ei");
  const menu = button("Menü öffnen");
  await expect(menu).toHaveCSS("-webkit-tap-highlight-color","rgba(0, 0, 0, 0)");
  await menu.tap();
  await expect(button("Rezepte")).toHaveAttribute("aria-current","page");
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.tap();
  await page.touchscreen.tap(330, 45);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await menu.tap();
  await button("Vorrat").tap();
  await menu.tap();
  await expect(button("Vorrat")).toHaveAttribute("aria-current","page");
  await button("Menü schließen").tap();
  expect((await button("Eier").locator("span").boundingBox()).height).toBeLessThan(32);
  await button("Eier").tap();
  await expect(page.getByText("Fehlt noch: Butter")).toBeVisible();
  const input = page.getByLabel("Was hast du zu Hause?");
  await input.fill("Butter, eier, Milch");
  await input.press("Enter");
  await expect(page.getByText(/Alle Zutaten vorhanden/)).toBeVisible();
  await expect(page.getByRole("button",{name:/entfernen/})).toHaveCount(3);
  const egg = button("Eier entfernen");
  expect((await egg.boundingBox()).height).toBeGreaterThanOrEqual(48);
  expect((await egg.locator("span").boundingBox()).height).toBeLessThan(32);
  await page.locator("article button").tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("heading",{name:"Rührei"})).toBeVisible();
  await button("Zurück").tap();
  await menu.tap();
  await button("Rezepte").tap();
  await expect(page.getByRole("searchbox")).toHaveValue("Ei");
  await page.reload();
  await menu.tap();
  await button("Vorrat").tap();
  await expect(page.getByText(/Alle Zutaten vorhanden/)).toBeVisible();
  await button("Eier entfernen").tap();
  await button("Butter entfernen").tap();
  await expect(page.getByText(/Noch kein Treffer/)).toBeVisible();
  await page.setViewportSize({width:320,height:568});
  await page.emulateMedia({colorScheme:"dark"});
  await input.fill("EineSehrLangeZutatOhneLeerzeichenFürDasSchmaleDisplay");
  await button("Zutaten hinzufügen").tap();
  await expect(page.getByText(/Noch kein Treffer/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const last = await button("Butter").boundingBox();
  expect(last.y + last.height).toBeLessThanOrEqual(568);
  await expect(menu).toBeInViewport();
});
