import { test, expect } from "@playwright/test";

test("assign ingredients, reopen the chart and reorder lines", async ({page}) => {
  let recipe = {
    id: 1, name: "Brownies", minutes: 45, cuisine: "", favorite: false,
    ingredients: "115 g Butter\n200 g Zucker\n2 Eier\n80 g Mehl\n30 g Kakao",
    steps: "Ofen vorheizen\nSchmelzen\nVerrühren\nUnterheben\nBacken",
    first_use: []
  };
  await page.route("**/__recipes", route => {
    const {op, fields} = route.request().postDataJSON();
    if (op === "save") recipe = {...recipe, ...fields};
    const replies = {status: 2, init: null, detail: recipe, save: null,
      list: {rows: [recipe], total: 1, count: 1, favorites: 0}};
    return route.fulfill({json: {Ok: replies[op]}});
  });
  await page.goto("/");
  const tap = name => page.getByRole("button", {name}).tap();
  await tap("Brownies 45");
  await tap("Ablaufplan");
  await tap("Zutaten zuordnen");
  const selects = page.locator("select");
  const uses = [2,3,3,4,4];
  for (const [i, index] of uses.entries()) await selects.nth(i).selectOption({index});
  await tap("Speichern");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(recipe.first_use).toEqual(uses);
  await tap("Brownies 45");
  await tap("Ablaufplan");
  await expect(page.locator("td").first()).toHaveAttribute("colspan", "5");
  await expect(page.locator("td[rowspan]")).toHaveCount(4);
  await expect(page.locator("td").nth(2)).toHaveAttribute("rowspan", "3");
  await expect(page.locator("th").last()).toHaveAttribute("colspan", "3");
  expect(await page.getByRole("dialog").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await tap("Liste");
  await expect(page.locator("li")).toHaveCount(10);
  await tap("Bearbeiten");
  await page.locator("[name=ingredients]").fill("2 Eier\n115 g Butter");
  await page.locator("[name=steps]").fill("Schmelzen\nBacken");
  expect(await selects.evaluateAll(nodes => nodes.map(n => n.selectedIndex))).toEqual([0,1]);
});
