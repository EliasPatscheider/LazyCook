import { test, expect } from "@playwright/test";

const button = (page, name) => page.getByRole("button", {name});
async function seed(page, legacy) {
  await page.route("**/__recipes", route => {
    const data = route.request().postDataJSON();
    if (data.op !== "init") return route.continue();
    return route.continue({postData: JSON.stringify({...data, legacy})});
  });
  await page.goto("/");
}

test("mobile list, reroll, favorite persistence and filtered picks", async ({page}) => {
  await page.goto("/");
  await expect(page.locator("article")).toHaveCount(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await button(page, "Zufälliges Rezept").tap();
  await expect(button(page, "Nochmal würfeln")).toBeVisible();
  const first = await page.getByRole("heading", {level:1}).innerText();
  await button(page, "Nochmal würfeln").tap();
  await expect(page.getByRole("heading", {level:1})).not.toHaveText(first);
  await button(page, "Zurück").tap();
  await button(page, "Favorit: Pilzrisotto").tap();
  await expect(button(page, "Favorit: Pilzrisotto")).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await button(page, "Favoriten").tap();
  await expect(page.locator("article")).toHaveCount(3);
  await page.getByRole("searchbox").fill("Champignons");
  await button(page, "Zufälliges Rezept").tap();
  await expect(page.getByRole("heading", {level:1})).toHaveText("Pilzrisotto");
  await expect(button(page, "Nochmal würfeln")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("searchbox").fill("xyz");
  await expect(button(page, "Zufälliges Rezept")).toBeDisabled();
  await button(page, "Alle Rezepte anzeigen").tap();
  await expect(page.locator("article")).toHaveCount(5);
});

test("empty collection, validation, create, edit, cancel and delete", async ({page}) => {
  await seed(page, "[]");
  await expect(button(page, "Zufälliges Rezept")).toBeDisabled();
  await button(page, "Rezept hinzufügen").tap();
  await page.getByLabel("Name").fill("  ");
  await page.getByLabel("Dauer").fill("10");
  for (const item of ["Mehl", "Wasser"]) {
    await page.getByLabel("Zutat", {exact:true}).fill(item);
    await button(page, "„" + item + "“ hinzufügen").tap();
  }
  await page.getByLabel("Schritt 1").fill("Mischen");
  await button(page, "Schritt hinzufügen").tap();
  await page.getByLabel("Schritt 2", {exact:true}).fill("Backen");
  await button(page, "Speichern").tap();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByLabel("Name").fill("Brot");
  await button(page, "Speichern").tap();
  await expect(page.getByRole("searchbox")).toBeVisible();
  await page.reload();
  await button(page, "Zufälliges Rezept").tap();
  await expect(page.locator("li")).toHaveCount(4);
  await button(page, "Bearbeiten").tap();
  await page.getByLabel("Name").fill("Fladen");
  await button(page, "Speichern").tap();
  await expect(page.getByRole("searchbox")).toBeVisible();
  await page.reload();
  await button(page, "Fladen 10").tap();
  const remove = button(page, "Löschen");
  await remove.tap();
  await expect(remove).toBeVisible();
  await remove.press("Space", {delay:1700});
  await expect(page.getByText("Deine Sammlung ist leer.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Deine Sammlung ist leer.")).toBeVisible();
});

test("large list limits rendering, retains search across all entries", async ({page}) => {
  await seed(page, JSON.stringify(Array.from({length:10000}, (_, id) => ({
    id, name: "Test " + id, minutes: 5, cuisine: "", ingredients: "Ei", steps: "Kochen", favorite: false
  }))));
  await expect(page.locator("article")).toHaveCount(40);
  await button(page, "Mehr anzeigen").tap();
  await expect(page.locator("article")).toHaveCount(80);
  await page.getByRole("searchbox").fill("9999");
  await button(page, "Zufälliges Rezept").tap();
  await expect(page.getByRole("heading", {level:1})).toHaveText("Test 9999");
});

test("failed writes leave the displayed recipe unchanged", async ({page}) => {
  await page.route("**/__recipes", route => route.request().postDataJSON().op === "favorite"
    ? route.fulfill({status: 503}) : route.continue());
  await page.goto("/");
  await button(page, "Favorit: Pilzrisotto").tap();
  await expect(page.getByRole("alert")).toContainText("Speichern fehlgeschlagen");
  await expect(button(page, "Favorit: Pilzrisotto")).toHaveAttribute("aria-pressed", "false");
});

test("corrupt legacy collection blocks editing", async ({page}) => {
  await seed(page, "invalid");
  await expect(page.getByRole("alert")).toContainText("nicht geladen");
  await expect(button(page, "Rezept hinzufügen")).toBeDisabled();
});

test("native bridge migrates localStorage once and keeps the original intact", async ({page}) => {
  const original = JSON.stringify([{id:1712345678901, name:"Knödel", minutes:30,
    favorite:true, ingredients:"Brot", steps:"Kochen", cuisine:"Südtirol"}]);
  await page.addInitScript(raw => {
    const key = "lazycook.recipes.v1";
    if (localStorage.getItem(key) === null) localStorage.setItem(key,raw);
    window.isTauri = true;
    window.__TAURI_INTERNALS__ = {
      async invoke(command, {request}) {
        if (command !== "recipes") throw Error("Unexpected command");
        const response = await fetch("/__recipes", {
          method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(request)
        });
        const result = await response.json();
        if ("Err" in result) throw result.Err;
        return result.Ok;
      }
    };
  }, original);
  await page.goto("/");
  const heart = button(page,"Favorit: Knödel");
  await expect(heart).toHaveAttribute("aria-pressed","true");
  await heart.tap();
  await expect(heart).toHaveAttribute("aria-pressed","false");
  await page.reload();
  await expect(heart).toHaveAttribute("aria-pressed","false");
  expect(await page.evaluate(() => localStorage.getItem("lazycook.recipes.v1"))).toBe(original);
});
