import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = "src-tauri/icons/android";

test("adaptive launcher has background, foreground and themed layers", () => {
  const xml = readFileSync(root + "/mipmap-anydpi-v26/ic_launcher.xml", "utf8");
  assert.match(xml, /@mipmap\/ic_launcher_foreground/);
  assert.match(xml, /@mipmap\/ic_launcher_monochrome/);
  assert.match(xml, /@color\/ic_launcher_background/);
  const manifest = JSON.parse(readFileSync("artwork/icon.json", "utf8"));
  assert.ok(readFileSync(root + "/values/ic_launcher_background.xml", "utf8")
    .toLowerCase().includes(manifest.bg_color));
  assert.deepEqual(readFileSync("static/favicon.png"), readFileSync("src-tauri/icons/32x32.png"));
});

test("all launcher densities have square legacy and adaptive PNGs", () => {
  for (const [density, scale] of Object.entries({mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4})) {
    for (const [suffix, size] of Object.entries({"":48, _round:48, _foreground:108, _monochrome:108})) {
      const png = readFileSync(root + "/mipmap-" + density + "/ic_launcher" + suffix + ".png");
      assert.equal(png.toString("ascii", 1, 4), "PNG");
      assert.equal(png.readUInt32BE(16), size * scale);
      assert.equal(png.readUInt32BE(20), size * scale);
    }
  }
});
