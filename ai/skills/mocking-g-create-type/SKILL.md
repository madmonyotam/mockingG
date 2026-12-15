---
name: mocking-g-create-type
description: Create a new mocking_g type in this project, in its own file under the mocks types folder, and register it in the mocks setup. Use when no existing mocking_g type can generate a field, or when the developer asks for a new mock type.
---

# Create a new mocking_g type

Read `.github/instructions/mocking-g.instructions.md` first. **Never** add or edit types inside `node_modules/mocking_g`.

## 1. Make sure it's needed

1. Look for an existing type that already does this:
   - built-in: `node_modules/mocking_g/types/collection/*.js`;
   - custom: `{{MOCKS_DIR}}/types/*.js`.
   Check the type's `generate` code, not only its name (for example the built-in `city` returns a city name, and `imageCity` returns a city image URL). If a type fits, use it instead.
2. If the developer hasn't approved a new type yet, propose it (key, what it generates, its `renderer` params) and wait for approval.
3. Choose a **unique** camelCase key. Make sure it doesn't exist in either location, because `gen.types.addTypes` silently overwrites duplicates, including built-in types.

## 2. Find the setup

Types are registered in `{{MOCKS_DIR}}/setup.js`. If it doesn't exist, search the project for `types.addTypes(` and follow that file's pattern. If you find more than one setup (several projects in the repository) and the developer didn't say which one, list them and ask which project the type is for. If there's no setup at all, suggest running `npx mocking_g init-ai` first.

## 3. Create the file

One new file per type: `{{MOCKS_DIR}}/types/<typeKey>Type.js`. Never put several new types in one file.

Plain type:

```js
const faker = require("faker");

module.exports = {
  cityName: {
    name: "city name",
    group: "location",
    pure: true,
    generate: () => faker.address.city()
  }
};
```

With params:

```js
const faker = require("faker");

module.exports = {
  plateNumber: {
    name: "plate number",
    group: "vehicle",
    renderer: {
      format: { type: "string", placeholder: "enter format like ###-##-###" }
    },
    generate: el => {
      const { value } = el;
      if (!value) return "missing value";
      if (value.format == null || value.format === "") return "missing property format";
      return faker.helpers.replaceSymbolWithNumber(value.format);
    }
  }
};
```

Needs the `gen` instance (for example to generate another schema) → export a factory:

```js
module.exports = gen => ({
  myType: {
    name: "my type",
    group: "categories",
    pure: true,
    generate: el => gen.generate("<library>.<schema>", 1)[0]
  }
});
```

Conventions:

- `group`: reuse a built-in group name when it fits (`names`, `fixed`, `web`, `number`, `text`, `work`, `location`, `finance`, `date`, `images`, `ids`, `random`, `categories`), otherwise a new lowercase name.
- `renderer`: one entry per param, with input type `string`, `number`, `array`, `autocomplete` or `autocompleteArray`. Params arrive in `el.value` with the same keys.
- Validate params and **return** an error string. Don't throw. Check for missing values with `== null` / `=== ""` rather than `!value.x`, so `0` and `false` are valid params.
- Values from the UI arrive as strings, so convert numbers with `Number(...)` and check `isNaN`.
- `pure: true` when prefix/suffix make no sense (numbers, booleans, objects, arrays).

### Dependencies

- mocking_g uses `faker` **v4**. If the type uses `faker` (or `moment` / `lodash`), check that it's listed in this project's `package.json` **and** installed (`node -e "require.resolve('faker')"`). Don't rely on the copy that comes with mocking_g. If it's missing, ask the developer before installing it, in the same dependencies section as `mocking_g` (for example `npm i faker@4`).
- Check that the faker method exists in v4: `node -e "console.log(typeof require('faker').<path>)"`.

## 4. Register it

In `{{MOCKS_DIR}}/setup.js`, inside the exported function, after the other registrations:

- plain type: `gen.types.addTypes(require("./types/<typeKey>Type"));`
- factory type: `gen.types.addTypes(require("./types/<typeKey>Type")(gen));`

Don't change anything else in `setup.js`.

## 5. Test it

Always run the generate check (it doesn't start the server):

```bash
node -e "const gen=require('mocking_g/generator/generator');gen.types.addTypes(require('mocking_g/types/collection/categoryTypes')(gen));require('./{{MOCKS_DIR}}/setup')(gen);console.log(JSON.stringify(gen.generate({ f: { type: '<typeKey>' } },3),null,2))"
```

Add `value` to the field when the type has params. The output must have no error strings.

If the project already has a test runner (`jest`, `vitest`, `mocha`... in `package.json`), also add `{{MOCKS_DIR}}/types/<typeKey>Type.test.js` with a few focused cases in that runner's style, and run only that file. Load the generator directly; don't require `mocking_g` or `{{MOCKS_DIR}}/index.js`, because they start the server:

```js
const gen = require("mocking_g/generator/generator");
gen.types.addTypes(require("./cityNameType"));

test("cityName generates a city name", () => {
  const [item] = gen.generate({ c: { type: "cityName" } }, 1);
  expect(typeof item.c).toBe("string");
  expect(item.c).not.toMatch(/^http/);
});
```

Don't add a test runner just for this.

## 6. Hand back

Report the new type key, its file, the registration line and its `value` params. Then go back to the schema you were building (`mocking-g-object-to-schema`) and use the new type there.
