import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const helpDirectory = path.join(rootDirectory, "public", "html", "help");
const outputFile = path.join(rootDirectory, "public", "html", "help.html");

const helpFiles = (await readdir(helpDirectory, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
  .map((entry) => entry.name)
  .sort((left, right) => {
    if (left === "contents.html") return -1;
    if (right === "contents.html") return 1;
    return left.localeCompare(right);
  });

if (helpFiles.length === 0) {
  throw new Error(`No HTML help files found in ${helpDirectory}`);
}

const sections = await Promise.all(
  helpFiles.map(async (fileName) => {
    const pageId = path.basename(fileName, ".html");
    const content = await readFile(path.join(helpDirectory, fileName), "utf8");
    const linkedContent = content.replace(
      /href=(["'])([^"']+)\1/gi,
      (attribute, quote, href) => {
        const target = href.match(/^([\w-]+)\.html$/i);
        return target ? `href=${quote}#${target[1]}${quote}` : attribute;
      },
    );

    return `    <section id="${pageId}">\n${linkedContent.trim()}\n    </section>`;
  }),
);

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Finance Planner Help</title>
    <style>
      body { font: 1rem/1.5 system-ui, sans-serif; margin: 0 auto; max-width: 52rem; padding: 1rem; }
      section { border-bottom: 1px solid #ccc; padding: 1rem 0; scroll-margin-top: 1rem; }
      li { margin-block: 0.25rem; }
    </style>
  </head>
  <body id="popup_top">
    <main>
      <h1>Finance Planner Help</h1>
${sections.join("\n")}
    </main>
  </body>
</html>
`;

await mkdir(path.dirname(outputFile), { recursive: true });
await writeFile(outputFile, html, "utf8");
console.log(
  `Built ${path.relative(rootDirectory, outputFile)} from ${helpFiles.length} help files.`,
);
