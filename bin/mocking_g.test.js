const fs = require("fs");
const os = require("os");
const path = require("path");
const { run } = require("./mocking_g");

const silent = { log: () => {}, error: () => {} };

describe("mocking_g init-ai", () => {
  let cwd;

  beforeEach(() => {
    cwd = fs.mkdtempSync(path.join(os.tmpdir(), "mocking-g-init-"));
  });

  afterEach(() => {
    fs.rmSync(cwd, { recursive: true, force: true });
  });

  const read = file => fs.readFileSync(path.join(cwd, file), "utf8");
  const exists = file => fs.existsSync(path.join(cwd, file));

  it("creates the Copilot files and the mocks folder", () => {
    expect(run(["init-ai"], { cwd, ...silent })).toBe(0);

    [
      ".github/instructions/mocking-g.instructions.md",
      ".github/skills/mocking-g-object-to-schema/SKILL.md",
      ".github/skills/mocking-g-object-to-schema/references/type-mapping.md",
      ".github/skills/mocking-g-create-type/SKILL.md",
      "mocks/setup.js",
      "mocks/index.js",
      "mocks/types/.gitkeep"
    ].forEach(file => expect(exists(file)).toBe(true));

    expect(JSON.parse(read("mocks/schemas/Gen.json"))).toEqual({});
    expect(read(".github/skills/mocking-g-create-type/SKILL.md")).toContain("mocks/types/<typeKey>Type.js");
    expect(read(".github/instructions/mocking-g.instructions.md")).not.toContain("{{MOCKS_DIR}}");
  });

  it("skips existing files, and --force overwrites only the Copilot files", () => {
    run(["init-ai"], { cwd, ...silent });
    const instructions = ".github/instructions/mocking-g.instructions.md";
    fs.writeFileSync(path.join(cwd, instructions), "custom");
    fs.writeFileSync(path.join(cwd, "mocks/setup.js"), "custom setup");
    fs.writeFileSync(path.join(cwd, "mocks/schemas/Gen.json"), '{"a":{}}');

    run(["init-ai"], { cwd, ...silent });
    expect(read(instructions)).toBe("custom");

    run(["init-ai", "--force"], { cwd, ...silent });
    expect(read(instructions)).not.toBe("custom");
    expect(read("mocks/setup.js")).toBe("custom setup");
    expect(read("mocks/schemas/Gen.json")).toBe('{"a":{}}');
  });

  it("uses the --dir folder in the created files and paths", () => {
    run(["init-ai", "--dir", "test/fake-data/"], { cwd, ...silent });

    expect(exists("test/fake-data/setup.js")).toBe(true);
    expect(exists("mocks")).toBe(false);
    const skill = read(".github/skills/mocking-g-object-to-schema/SKILL.md");
    expect(skill).toContain("require('./test/fake-data/setup')(gen)");
    expect(skill).not.toMatch(/\bmocks\//);
  });

  it("--no-scaffold creates only the Copilot files", () => {
    expect(run(["init-ai", "--no-scaffold"], { cwd, ...silent })).toBe(0);

    expect(fs.readdirSync(cwd)).toEqual([".github"]);
    expect(exists(".github/skills/mocking-g-object-to-schema/references/type-mapping.md")).toBe(true);
    expect(read(".github/instructions/mocking-g.instructions.md")).not.toContain("{{MOCKS_DIR}}");
  });

  it("rejects a --dir outside the project and unknown commands", () => {
    expect(run(["init-ai", "--dir", "../outside"], { cwd, ...silent })).toBe(1);
    expect(run(["init-ai", "--dir", path.join(cwd, "abs")], { cwd, ...silent })).toBe(1);
    expect(run(["unknown"], { cwd, ...silent })).toBe(1);
    expect(fs.readdirSync(cwd)).toEqual([]);
  });

  it("creates a setup.js that points the generator at the new schemas folder", () => {
    run(["init-ai"], { cwd, ...silent });
    fs.writeFileSync(
      path.join(cwd, "mocks/schemas/Gen.json"),
      JSON.stringify({ shop: { item: { name: { type: "fixedValue", value: { "fixed value": "pen" } } } } })
    );

    jest.isolateModules(() => {
      const gen = require("../generator/generator");
      require(path.join(cwd, "mocks/setup.js"))(gen);
      expect(gen.generate("shop.item", 2)).toEqual([{ name: "pen" }, { name: "pen" }]);
    });
  });
});
