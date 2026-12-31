import { test, expect } from "@playwright/test";

test("manual themes persist and System resumes live changes", async ({page}) => {
  await page.route("**/__recipes", route => {
    const {op} = route.request().postDataJSON();
    const replies = {status: 2, init: null, list: {rows: [], total: 0, count: 0, favorites: 0}};
    return route.fulfill({json: {Ok: replies[op]}});
  });
  await page.setViewportSize({width:320,height:568});
  const menu = page.getByRole("button", {name:"Menü öffnen"});
  const radio = name => page.getByRole("radio", {name});
  const root = page.locator("html");
  await page.emulateMedia({colorScheme:"light"});
  await page.goto("/");
  await menu.tap();
  await expect(radio("System")).toBeChecked();
  await radio("Dunkel").tap();
  await expect(root).toHaveCSS("color-scheme","dark");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content","#1b1315");
  await page.reload();
  await expect(root).toHaveCSS("color-scheme","dark");
  await menu.tap();
  await expect(radio("Dunkel")).toBeChecked();
  await radio("Hell").tap();
  await page.emulateMedia({colorScheme:"dark"});
  await expect(root).toHaveCSS("color-scheme","light");
  await page.reload();
  await menu.tap();
  await expect(radio("Hell")).toBeChecked();
  await radio("System").tap();
  await expect(root).toHaveCSS("color-scheme","dark");
  await page.emulateMedia({colorScheme:"light"});
  await expect(root).toHaveCSS("color-scheme","light");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content","#fff7f5");
  expect(await page.locator("#menu").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test("Tomato follows the system theme while editing a recipe", async ({page}) => {
  await page.route("**/__recipes", route => {
    const {op} = route.request().postDataJSON();
    const replies = {status: 2, init: null, editorOptions: {ingredients: [], cuisines: []}, list: {rows: [], total: 0, count: 0, favorites: 0}};
    return route.fulfill({json: {Ok: replies[op]}});
  });
  await page.emulateMedia({colorScheme:"light"});
  await page.goto("/");
  await page.getByRole("button", {name:"Rezept hinzufügen"}).tap();
  const name = page.getByLabel("Name");
  await name.fill("Tomatensuppe");
  for (const [colorScheme, background, accent, surface, text] of [
    ["light", "rgb(255, 247, 245)", "rgb(180, 46, 45)", "rgb(248, 230, 227)", "rgb(51, 27, 30)"],
    ["dark", "rgb(27, 19, 21)", "rgb(255, 128, 115)", "rgb(48, 33, 36)", "rgb(255, 244, 240)"]
  ]) {
    await page.emulateMedia({colorScheme});
    await expect(page.locator("html")).toHaveCSS("background-color", background);
    await expect(page.getByRole("main").locator(".brand")).toHaveCSS("background-color", accent);
    const save = page.getByRole("button", {name:"Speichern"});
    await expect(save).toHaveText("");
    await expect(save).toHaveCSS("background-color", accent);
    await expect(name).toHaveCSS("background-color", surface);
    await expect(name).toHaveCSS("color", text);
    await expect(name).toHaveValue("Tomatensuppe");
  }
});
