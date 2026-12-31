import { test, expect } from "@playwright/test";

test("scroll only the collection and return from recipe pages", async ({page}) => {
  const rows = Array.from({length:35}, (_, id) => ({
    id, name:"Gericht " + id, minutes:15, cuisine:"Deutsch", favorite:false
  }));
  let saved;
  await page.route("**/__recipes", route => {
    const {op, id, fields} = route.request().postDataJSON();
    const detail = {...rows[id ?? 0], ingredients:"Butter\nSalz", steps:"Schmelzen\nWürzen"};
    if (op === "save") saved = fields;
    const data = {status:2, init:null, list:{rows, count:35, total:35, favorites:0},
      detail, pick:detail, editorOptions:{ingredients:["Butter"], cuisines:["Deutsch"]}, save:null};
    return route.fulfill({json:{Ok:data[op]}});
  });
  await page.setViewportSize({width:320,height:568});
  await page.goto("/");
  const button = name => page.getByRole("button",{name, exact:true});
  const list = page.locator(".results");
  const search = page.getByRole("searchbox");
  await expect(search).toBeVisible();
  const before = await search.boundingBox();
  const top = await list.evaluate(el => el.scrollTop = 850);
  await expect.poll(() => list.evaluate(el => el.scrollTop)).toBe(top);
  expect(await search.boundingBox()).toEqual(before);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(568);
  const open = page.locator(".row").nth(11);
  await open.tap();
  await expect(page.getByRole("heading",{name:"Gericht 11"})).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Ablaufplan")).toHaveCount(0);
  await button("Zurück").tap();
  await expect(search).toBeVisible();
  expect(await list.evaluate(el => el.scrollTop)).toBe(top);
  await button("Zufälliges Rezept").tap();
  await button("Nochmal würfeln").tap();
  await button("Bearbeiten").tap();
  await page.getByLabel("Küche").fill("ita");
  await button("Italienisch").tap();
  await button("Schritt 2 entfernen").tap();
  await button("Speichern").tap();
  await expect(search).toBeVisible();
  expect(saved).toMatchObject({cuisine:"Italienisch", steps:"Schmelzen"});
  expect(saved).not.toHaveProperty("first_use");
});

test("system back follows menu, pantry, recipe, edit and delete history", async ({page}) => {
  const recipe = {id:1, name:"Brot", cuisine:"", minutes:45, ingredients:"Mehl", steps:"Backen"};
  const writes = [];
  await page.route("**/__recipes", route => {
    const {op} = route.request().postDataJSON();
    if (op === "save" || op === "delete") writes.push(op);
    const replies = {status:2, init:null, list:{rows:[recipe],count:1,total:1,favorites:0},
      editorOptions:{ingredients:["Mehl"],cuisines:[]}, detail:recipe, delete:null,
      suggest:{count:1, rows:[{...recipe,total:1,missing:[]}],ideas:[]}};
    return route.fulfill({json:{Ok:replies[op]}});
  });
  await page.addInitScript(() => localStorage.setItem("lazycook.pantry.v1", '["Mehl"]'));
  await page.goto("/");
  const tap = name => page.getByRole("button",{name,exact:true}).tap();
  const heading = name => expect(page.getByRole("heading",{name,exact:true})).toBeVisible();
  const search = page.getByRole("searchbox");
  await search.fill("Bro");
  await tap("Menü öffnen");
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await tap("Menü öffnen");
  await tap("Vorrat");
  await heading("Mein Vorrat");
  await page.locator("article .row").tap();
  for (const name of ["Zurück", "Bearbeiten", "Löschen"]) {
    const action = page.getByRole("button", {name, exact:true});
    await expect(action).toHaveText(name);
    await expect(action.locator("svg")).toBeVisible();
    await expect(action).toHaveCSS("border-top-style", "solid");
    await expect(action).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  }
  await tap("Bearbeiten");
  await expect(page.getByRole("button",{name:"Speichern"})).toHaveText("");
  await expect(page.getByRole("button",{name:"Löschen"})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Zurück"})).toHaveText("");
  await page.getByLabel("Name").fill("Entwurf");
  await page.goBack();
  await heading("Brot");
  await tap("Löschen");
  await expect(page.getByText("Dieses Rezept endgültig löschen?")).toHaveCount(0);
  await heading("Brot");
  await page.goBack();
  await heading("Mein Vorrat");
  await page.goBack();
  await expect(search).toHaveValue("Bro");
  await tap("Rezept hinzufügen");
  await page.goBack();
  await expect(search).toHaveValue("Bro");
  expect(writes).toEqual([]);
  await page.locator("article .row").tap();
  const remove = page.getByRole("button",{name:"Löschen"});
  await expect(remove).toHaveText("Löschen");
  await expect(remove.locator("svg")).toBeVisible();
  await expect(remove).toHaveAccessibleDescription(/1,5 Sekunden/);
  await remove.scrollIntoViewIfNeeded();
  const box = await remove.boundingBox();
  const point = {x:box.x + box.width/2, y:box.y + box.height/2};
  const session = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => session.send("Input.dispatchTouchEvent", {type, touchPoints});
  await touch("touchStart", point);
  await expect(remove).toHaveAttribute("data-holding","true");
  await touch("touchMove", {...point, x:point.x - 90});
  await expect(remove).toHaveAttribute("data-holding","false");
  await touch("touchEnd");
  await remove.press("Space", {delay:100});
  await expect(remove).toHaveAttribute("data-holding","false");
  expect(writes).toEqual([]);
  await touch("touchStart", point);
  await expect(remove).toHaveAttribute("data-holding","true");
  await expect(search).toBeVisible();
  await touch("touchEnd");
  await expect(search).toBeVisible();
  expect(writes).toEqual(["delete"]);
  await expect.poll(() => page.evaluate(() => history.state.mode)).toBe("home");
  await page.locator("article .row").tap();
  await remove.press("Space", {delay: 1700});
  await expect(search).toBeVisible();
  expect(writes).toEqual(["delete", "delete"]);
});
