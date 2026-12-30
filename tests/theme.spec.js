import { test, expect } from "@playwright/test";

test("Tomato follows the system theme while editing a recipe", async ({page}) => {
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
    await expect(page.locator(".brand")).toHaveCSS("background-color", accent);
    await expect(page.getByRole("button", {name:"Speichern"})).toHaveCSS("background-color", accent);
    await expect(name).toHaveCSS("background-color", surface);
    await expect(name).toHaveCSS("color", text);
    await expect(name).toHaveValue("Tomatensuppe");
  }
});
