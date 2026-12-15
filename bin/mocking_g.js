#!/usr/bin/env node
const fs = require("fs");
const path = require("path");

const AI_DIR = path.join(__dirname, "..", "ai");
const DIR_TOKEN = /\{\{MOCKS_DIR\}\}/g;

const USAGE = `Usage: mocking_g init-ai [--dir <folder>] [--no-scaffold] [--force]

Sets up GitHub Copilot support for mocking_g in the current project:
  .github/instructions/mocking-g.instructions.md
  .github/skills/mocking-g-object-to-schema/
  .github/skills/mocking-g-create-type/
  <folder>/setup.js, <folder>/index.js, <folder>/schemas/Gen.json, <folder>/types/

Run it from the repository root (Copilot reads .github from there).

Options:
  --dir <folder>  folder for schemas and custom types (default: mocks)
  --no-scaffold   create only the Copilot files (.github), not <folder>.
                  For projects that already use mocking_g with their own
                  setPath/addTypes setup. Then edit the .github files so
                  their paths point to your schema file and types.
  --force         overwrite the Copilot files (.github) if they exist.
                  Files in <folder> are never overwritten.
  --help          show this message`;

const aiFiles = [
  ["instructions/mocking-g.instructions.md", ".github/instructions/mocking-g.instructions.md"],
  ["skills/mocking-g-object-to-schema/SKILL.md", ".github/skills/mocking-g-object-to-schema/SKILL.md"],
  ["type-mapping.md", ".github/skills/mocking-g-object-to-schema/references/type-mapping.md"],
  ["skills/mocking-g-create-type/SKILL.md", ".github/skills/mocking-g-create-type/SKILL.md"]
];

const setupTemplate = `const path = require("path");

// Applies this project's mocking_g setup to a gen instance.
// Register every custom type here, one file per type in ./types:
//   gen.types.addTypes(require("./types/<typeKey>Type"));
//   gen.types.addTypes(require("./types/<typeKey>Type")(gen)); // factory types that need gen
module.exports = gen => {
  gen.schemas.setPath(path.join(__dirname, "schemas"));

  return gen;
};
`;

const indexTemplate = `// Starts the mocking_g UI (http://localhost:5588/mocking_G) and returns the configured gen.
// Usage: const gen = require("./{{MOCKS_DIR}}"); gen.generate("library.schema", 10);
const gen = require("mocking_g");

module.exports = require("./setup")(gen);
`;

const scaffoldFiles = dir => [
  [`${dir}/setup.js`, setupTemplate],
  [`${dir}/index.js`, indexTemplate],
  [`${dir}/schemas/Gen.json`, "{}\n"],
  [`${dir}/types/.gitkeep`, ""]
];

const parseArgs = argv => {
  const [command, ...rest] = argv;
  const options = { command, dir: "mocks", force: false, scaffold: true, help: false };

  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg === "--force") options.force = true;
    else if (arg === "--no-scaffold") options.scaffold = false;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--dir") {
      options.dir = rest[++i];
      if (!options.dir) throw new Error("--dir needs a folder name");
    } else if (arg.startsWith("--dir=")) options.dir = arg.slice("--dir=".length);
    else throw new Error(`unknown option ${arg}`);
  }

  return options;
};

const normalizeDir = dir => {
  const normalized = path.posix.normalize(dir.replace(/\\/g, "/")).replace(/\/+$/, "");
  if (!normalized || normalized === "." || path.posix.isAbsolute(normalized) || normalized.startsWith("..")) {
    throw new Error(`--dir must be a folder inside the project, got "${dir}"`);
  }
  return normalized;
};

const writeFile = (cwd, relPath, content, overwrite, result) => {
  const target = path.join(cwd, relPath);
  const exists = fs.existsSync(target);

  if (exists && !overwrite) {
    result.skipped.push(relPath);
    return;
  }

  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
  (exists ? result.overwritten : result.created).push(relPath);
};

const initAi = ({ cwd, dir, force, scaffold = true }) => {
  const result = { created: [], overwritten: [], skipped: [] };
  const fill = text => text.replace(DIR_TOKEN, dir);

  aiFiles.forEach(([source, target]) => {
    const content = fill(fs.readFileSync(path.join(AI_DIR, source), "utf8"));
    writeFile(cwd, target, content, force, result);
  });

  if (scaffold) {
    scaffoldFiles(dir).forEach(([target, content]) => {
      writeFile(cwd, target, fill(content), false, result);
    });
  }

  return result;
};

const run = (argv, { cwd = process.cwd(), log = console.log, error = console.error } = {}) => {
  let options;
  try {
    options = parseArgs(argv);
  } catch (e) {
    error(`mocking_g: ${e.message}\n\n${USAGE}`);
    return 1;
  }

  if (options.help || options.command === "--help" || options.command === "-h") {
    log(USAGE);
    return 0;
  }

  if (options.command !== "init-ai") {
    error(options.command ? `mocking_g: unknown command "${options.command}"\n\n${USAGE}` : USAGE);
    return 1;
  }

  let dir;
  try {
    dir = normalizeDir(options.dir);
  } catch (e) {
    error(`mocking_g: ${e.message}`);
    return 1;
  }

  const result = initAi({ cwd, dir, force: options.force, scaffold: options.scaffold });
  const list = (title, items) => items.length && log(`${title}:\n${items.map(f => `  ${f}`).join("\n")}`);

  list("Created", result.created);
  list("Overwritten", result.overwritten);
  list("Skipped (already exists)", result.skipped);

  if (!options.scaffold) {
    log(`
IMPORTANT: no "${dir}" folder was created. The Copilot files in .github still use the
default paths "${dir}/setup.js", "${dir}/schemas/Gen.json" and "${dir}/types/".
Edit them so they point to your project:
  - the file that calls gen.schemas.setPath(...) and gen.types.addTypes(...)
  - your schema file (the JSON file in the setPath folder)
  - the folder of your custom types
If the repository has several mock projects, list each one in
.github/instructions/mocking-g.instructions.md. Copilot asks which project a mock is for.`);
    return 0;
  }

  log(`
Next steps:
  - Use the mocks in your code: const gen = require("./${dir}");
  - In Copilot chat, paste an example object and ask to add it as a mock.`);

  return 0;
};

if (require.main === module) {
  process.exitCode = run(process.argv.slice(2));
}

module.exports = { run, initAi };
