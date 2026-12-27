// Puts the whole game into one file, dist/index.html, which plays from a disk or any web host.
import fs from "node:fs";
const web = (f, as) => fs.readFileSync(new URL("../web/" + f, import.meta.url), as);
const wasm = web("dawn-dash.wasm"), imports = WebAssembly.Module.imports(new WebAssembly.Module(wasm));
if (imports.length) throw new Error("the core must import nothing: " + JSON.stringify(imports));
const css = web("style.css", "utf8").replace("url(grenze-gotisch.woff2)", () => `url(data:font/woff2;base64,${web("grenze-gotisch.woff2", "base64")})`);
const page = web("index.html", "utf8")
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`)
  .replace(/<script src="(.+?)"><\/script>/g, (_, f) => (f === "draw.js" ? `<script>window.DAWN_DASH_WASM="${wasm.toString("base64")}"</script>\n` : "") + `<script>${web(f, "utf8")}</script>`);
fs.mkdirSync(new URL("../dist/", import.meta.url), { recursive: true }); fs.writeFileSync(new URL("../dist/index.html", import.meta.url), page);
console.log(`core ${wasm.length} bytes, no imports; dist/index.html ${page.length} bytes`);
