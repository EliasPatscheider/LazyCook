import { copyFileSync, cpSync, readdirSync } from "node:fs";
import { join } from "node:path";

const generated = "src-tauri/target/icons-out";
const icons = "src-tauri/icons";

for (const file of readdirSync(generated, { withFileTypes: true })) {
  if (file.isFile() && /\.(png|ico|icns)$/.test(file.name)) {
    copyFileSync(join(generated, file.name), join(icons, file.name));
  }
}
cpSync(join(generated, "android"), join(icons, "android"), { recursive: true });
copyFileSync(join(icons, "32x32.png"), "static/favicon.png");
