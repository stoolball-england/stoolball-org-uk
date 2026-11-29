// Compiles the SCSS files in Stoolball.Web to .css and .min.css files alongside them.
//
// Runs as part of 'dotnet build' (see Stoolball.Web/Directory.Build.targets), or on its own:
//   npm run build:css
//   npm run watch:css   (compiles again on every change)
import { readdirSync, watch, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as sass from "sass";

const cssFolder = fileURLToPath(
  new URL("../Stoolball.Web/wwwroot/css/", import.meta.url),
);

const options = {
  // Bootstrap 4 relies on these features, and so do our files that import it
  silenceDeprecations: [
    "abs-percent",
    "color-functions",
    "global-builtin",
    "import",
    "mixed-decls",
    "slash-div",
  ],
};

function build() {
  // Files starting with _ are partials, which are only compiled as part of the files that import them
  const files = readdirSync(cssFolder).filter(
    (file) => file.endsWith(".scss") && !file.startsWith("_"),
  );
  if (files.length === 0) {
    throw new Error(`No SCSS files found in ${cssFolder}`);
  }

  // Compile everything before writing anything, so that an error never leaves some files updated and others not
  const compiled = files.map((file) => {
    const path = join(cssFolder, file);
    return {
      output: join(cssFolder, basename(file, ".scss")),
      css: sass.compile(path, options).css,
      // Any warnings were already reported by the first compilation
      minified: sass.compile(path, {
        ...options,
        style: "compressed",
        logger: sass.Logger.silent,
      }).css,
    };
  });
  for (const { output, css, minified } of compiled) {
    writeFileSync(`${output}.css`, `${css}\n`);
    writeFileSync(`${output}.min.css`, `${minified}\n`);
  }
  console.log(`Compiled ${files.length} SCSS files in ${cssFolder}`);
}

// Returns whether compilation succeeded
function tryBuild() {
  try {
    build();
    return true;
  } catch (error) {
    console.error(error.message);
    return false;
  }
}

const succeeded = tryBuild();
if (process.argv.includes("--watch")) {
  console.log("Watching for changes. Press Ctrl+C to stop.");
  let timer;
  watch(cssFolder, (_event, file) => {
    if (!file?.endsWith(".scss")) return;
    // Saving a file can raise several events
    clearTimeout(timer);
    timer = setTimeout(tryBuild, 100);
  });
} else if (!succeeded) {
  process.exitCode = 1;
}
