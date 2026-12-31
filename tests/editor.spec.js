import { test, expect } from "@playwright/test";

test("mobile editor selects, creates and edits ingredients inline", async ({page}) => {
  let saved;
  await page.route("**/__recipes", route => {
    const {op, fields} = route.request().postDataJSON();
    if (op === "save") saved = fields;
    const replies = {status: 2, init: null, editorOptions: {ingredients: ["Mehl", "Weizenmehl", "Milch"], cuisines:["Ladinisch"]},
      list: {rows: [], total: 0, count: 0, favorites: 0}, save: null};
    return route.fulfill({json: {Ok: replies[op]}});
  });
  await page.setViewportSize({width:320,height:568});
  await page.goto("/");
  const button = name => page.getByRole("button", {name, exact:true});
  await button("Rezept hinzufügen").tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByLabel("Name").fill("Brot");
  await button("30 Min.").tap();
  await page.getByLabel("Küche").fill("lad");
  await button("Ladinisch").tap();
  const input = page.getByLabel("Zutat", {exact:true});
  await input.fill("250g meh");
  await expect(button("250 g Weizenmehl")).toBeInViewport();
  await button("250 g Mehl").tap();
  await button("250 g Mehl").tap();
  const edit = page.getByLabel("Zutat bearbeiten");
  await expect(edit).toHaveValue("250 g Mehl");
  await edit.fill("300 g Mehl");
  await button("300 g Mehl").tap();
  for (const [text, result] of [["1,5l mil", "1,5 l Milch"], ["2 Eier", "2 Eier"], ["½ TL Salz", "½ TL Salz"]]) {
    await input.fill(text);
    if (text.endsWith("mil")) await button(result).tap();
    else await input.press("Enter");
    await expect(button(result)).toBeVisible();
  }
  await input.fill("Hefe");
  await button("„Hefe“ hinzufügen").tap();
  await input.fill("hefe");
  await expect(button("„hefe“ hinzufügen")).toHaveCount(0);
  await input.clear();
  const first = page.getByLabel("Schritt 1", {exact:true});
  await first.fill("Mit beiden Händen kneten. ".repeat(10));
  await button("Schritt hinzufügen").tap();
  const second = page.getByLabel("Schritt 2", {exact:true});
  await expect(second).toBeFocused();
  await second.fill("Backen");
  await expect.poll(() => first.evaluate(el => el.scrollHeight <= el.clientHeight && el.clientWidth >= 275)).toBe(true);
  await first.fill("Kneten");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await button("Speichern").tap();
  await expect(page.getByRole("searchbox")).toBeVisible();
  expect(saved).toMatchObject({ingredients:"300 g Mehl\n1,5 l Milch\n2 Eier\n½ TL Salz\nHefe", steps:"Kneten\nBacken", minutes:30, cuisine:"Ladinisch"});
  await button("Rezept hinzufügen").tap();
  await button("Zurück").tap();
  await expect(page.getByRole("searchbox")).toBeVisible();
});

test("inline errors guide corrections without losing the recipe draft", async ({page}) => {
  let attempts = 0;
  await page.route("**/__recipes", route => {
    const {op} = route.request().postDataJSON();
    if (op === "save" && ++attempts === 1) return route.fulfill({status:503});
    const replies = {status:2, init:null, editorOptions:{ingredients:[], cuisines:[]},
      list:{rows:[], total:0, count:0, favorites:0}, save:null};
    return route.fulfill({json:{Ok:replies[op]}});
  });
  await page.setViewportSize({width:320,height:568});
  await page.goto("/");
  const tap = name => page.getByRole("button",{name,exact:true}).tap();
  await tap("Rezept hinzufügen");
  const name = page.getByLabel("Name",{exact:true});
  const minutes = page.getByLabel("Dauer");
  const ingredient = page.getByLabel("Zutat",{exact:true});
  const step = page.getByLabel("Schritt 1",{exact:true});
  await expect(page.getByRole("alert")).toHaveCount(0);
  await name.fill("  ");
  await ingredient.fill("250 g");
  await step.fill("  ");
  await tap("Speichern");
  await expect(name).toBeFocused();
  await expect(page.getByRole("alert")).toHaveCount(4);
  await expect(ingredient).toHaveAccessibleDescription(/Namen der Zutat/);
  await name.fill("Brot");
  await minutes.fill("1.5");
  await tap("Speichern");
  await expect(minutes).toBeFocused();
  await expect(minutes).toHaveAccessibleDescription(/ganze Minuten/);
  await tap("30 Min.");
  await tap("Speichern");
  await expect(ingredient).toBeFocused();
  await expect(ingredient).toHaveValue("250 g");
  await ingredient.fill("250 g Mehl");
  await tap("Speichern");
  await expect(step).toBeFocused();
  await step.fill("Kneten");
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(attempts).toBe(0);
  await tap("Speichern");
  await expect(page.getByRole("alert")).toContainText("Speichern fehlgeschlagen");
  await expect(name).toHaveValue("Brot");
  await expect(step).toHaveValue("Kneten");
  await tap("Speichern");
  await expect(page.getByRole("searchbox")).toBeVisible();
});
