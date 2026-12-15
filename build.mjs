// One offline HTML file. Only bundle explicitly imported site assets.
import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const bundle = await build({
  entryPoints: ["site/main.ts", "site/style.css"],
  bundle: true,
  minify: true,
  target: "es2022",
  loader: { ".woff2": "dataurl" },
  outdir: "dist",
  write: false,
});
const asset = name => bundle.outputFiles.find(file => file.path.endsWith(name)).text;
const fonts = ["@fontsource-variable/dm-sans", "@fontsource-variable/newsreader", "@fontsource/ibm-plex-mono"];
const fontLicense = (await Promise.all(fonts.map(font =>
  readFile(`node_modules/${font}/LICENSE`, "utf8")))).join("\n");
const page = (await readFile("site/index.html", "utf8"))
  .replace("<!-- style -->", () => `<style>/* ${fontLicense} */\n${asset("style.css")}</style>`)
  .replace("<!-- app -->", () => `<script>${asset("main.js")}</script>`);
await mkdir("dist", {recursive: true});
await writeFile("dist/index.html", page);
console.log("Built dist/index.html");
