---
name: create-gen-type
description: Create a new mockingG type in its own file under types/collection, register it, and test it. Use when no existing type can generate a field, or when the developer asks for a new type.
---

# Create a new GEN type

Read `.github/copilot-instructions.md` first.

## 1. Make sure it's needed

1. Search all `types/collection/*.js` for a type that already does this. Check the type's `generate` code, not only its name (for example `city` returns a city name, and `imageCity` returns a city image URL). If a type fits, use it instead.
2. If the developer hasn't approved a new type yet, propose it (key, what it generates, its `renderer` params) and wait for approval.
3. Choose a **unique** camelCase key. Search for `<key> *:` in `types/collection` and make sure it doesn't exist anywhere, because `addTypes` silently overwrites duplicates.

## 2. Create the file

One new file per type: `types/collection/<typeKey>Type.js`. Never add new types to existing collection files.

Plain type (most cases):

```js
const faker = require("faker");
const translate = require("../../translate/getTranslate");

const cityNameType = {
  cityName: {
    name: "city name",
    group: "location",
    pure: true,
    generate: el => {
      return faker.address.city();
    }
  }
};

module.exports = cityNameType;
```

With params:

```js
const faker = require("faker");
const translate = require("../../translate/getTranslate");

const plateNumberType = {
  plateNumber: {
    name: "plate number",
    group: "vehicle",
    renderer: {
      format: {
        type: "string",
        placeholder: translate("enter format like ###-##-###")
      }
    },
    generate: el => {
      const { value } = el;
      if (!value) return translate("missing value");
      if (!value.format) return translate("missing property format");
      return faker.helpers.replaceSymbolWithNumber(value.format);
    }
  }
};

module.exports = plateNumberType;
```

Conventions:

- `group`: reuse an existing group name when it fits (`names`, `fixed`, `web`, `number`, `text`, `work`, `location`, `finance`, `date`, `images`, `ids`, `random`, `categories`), otherwise a new lowercase name.
- `renderer`: one entry per param, with input type `string`, `number`, `array`, `autocomplete` or `autocompleteArray`. Params arrive in `el.value` with the same keys.
- Validate params and **return** an error string with `translate(...)`. Don't throw. Check for missing values with `=== undefined` / `== null` rather than `!value.x`, so `0`, `false` and `""` are valid params.
- Values come from the UI as strings, so convert numbers with `Number(...)` and check `isNaN`.
- `pure: true` when prefix/suffix make no sense (numbers, booleans, objects, arrays).
- Use only existing dependencies (`faker` v4, `moment`, `lodash`). Check that the faker method exists in v4 (`node -e "console.log(typeof require('faker').<path>)"`).
- `generate(el, field)`: `field` is a unique path per schema field, used for per-field state (see `serialId`, `fromArraySerial`).

## 3. Register it

- Plain type → `generator/generator.js`: add `const <typeKey>Type = require("../types/collection/<typeKey>Type");` after the other collection requires, and `types.addTypes(<typeKey>Type);` after the other `addTypes` calls. The file uses CRLF line endings, so keep them (don't rewrite the file with LF).
- Needs the `gen` instance (generates other schemas, like `categoryTypes.js`) → export a factory `gen => ({ <typeKey>: {...} })`, and register it in `index.js` next to `categoryTypes`: `gen.types.addTypes(require("./types/collection/<typeKey>Type")(gen));`.

Don't change any other generator, schema or UI logic.

## 4. Test it

Add `types/collection/<typeKey>Type.test.js` with a few focused cases through the real generator:

```js
const gen = require("../../generator/generator");

describe("cityName type", () => {
  it("is registered", () => {
    expect(gen.types.getTypeByKey("cityName")).toBeDefined();
  });

  it("generates a city name", () => {
    const [item] = gen.generate({ c: { type: "cityName" } }, 1);
    expect(typeof item.c).toBe("string");
    expect(item.c).not.toMatch(/^http/);
  });
});
```

For a type with params, also test the generated output for valid params and the error string for missing params. Then run **only the new test file**:

```bash
npx jest types/collection/<typeKey>Type.test.js
```

Don't run the full `npm test` while `Gen.json` has changes, because existing tests write test libraries into `schemas/projects/Gen.json`. If you need the full suite, copy `Gen.json` first and restore the copy afterwards. Your new test must not add schemas (`addSchema`/`addLibrary`); use inline schemas with `gen.generate({...})`. For a factory type registered in `index.js`, test it by calling the factory with `gen` and adding it in the test (don't require `index.js`, it starts the server).

## 5. Hand back

Report the new type key, its file, the registration line and its `value` params, then go back to the schema you were building (`object-to-gen-schema`) and use the new type there.
