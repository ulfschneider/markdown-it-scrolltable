// Shows the results of the plugin in the browser: npm run preview
// Renders test/preview.md, or another Markdown file: npm run preview my-file.md
import { spawn } from "node:child_process";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import markdownIt from "markdown-it";
import markdownItScrolltable from "../index.js";

const source =
  process.argv[2] ?? fileURLToPath(new URL("preview.md", import.meta.url));
const output = fileURLToPath(new URL("preview.html", import.meta.url));

const content = markdownIt({ html: true })
  .use(markdownItScrolltable)
  .render(fs.readFileSync(source, "utf8"));

fs.writeFileSync(
  output,
  `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Preview of markdown-it-scrolltable</title>
<style>
  body { max-width: 50rem; margin: 2rem auto; padding: 0 1rem; font-family: sans-serif; line-height: 1.5; }
  h2 { margin-top: 3rem; }
  th, td { padding: 0.25rem 0.75rem; border: 1px solid #ccc; }
  th { white-space: nowrap; }
</style>
${content}
</html>
`,
);
console.log(`Written to ${output}`);

if (!process.env.CI) {
  const [command, ...args] = {
    darwin: ["open"],
    win32: ["cmd", "/c", "start", ""],
  }[process.platform] ?? ["xdg-open"];
  spawn(command, [...args, output], { stdio: "ignore", detached: true })
    .on("error", () => console.log("Open the file in your browser"))
    .unref();
}
