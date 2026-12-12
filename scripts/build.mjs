// Builds public/app.min.js (the one file index.html loads) from the source files in public/.
// Edit the source files (shop.js, shop2.js ...), then run:   npm install   (once)   and   npm run build
// Then bump the ?v= number of app.min.js in public/index.html so browsers load the new file.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { minify } from "terser";

const pub = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
// The ORDER matters (later files build on earlier ones).
export const SOURCES = [
  "install.js", "lang.js", "shop.js", "shop2.js", "shop3.js", "shop4.js", "shop5.js",
  "account.js", "shop6.js", "social.js", "checkout-form.js", "freebar.js", "theme.js", "homebar.js"
];

const code = SOURCES.map(f => fs.readFileSync(path.join(pub, f), "utf8")).join("\n");
const out = await minify(code, { compress: true, mangle: true, format: { comments: false } });
if (out.error) throw out.error;
fs.writeFileSync(path.join(pub, "app.min.js"), out.code + "\n");
console.log("public/app.min.js written: " + out.code.length + " bytes from " + SOURCES.length + " files");
