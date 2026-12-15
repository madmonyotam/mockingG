---
applyTo: "**"
---

# mocking_g – mock data

This project generates mock data with the `mocking_g` npm package. Schemas are built from **types**.

## Where things are

| what | where |
| --- | --- |
| Setup: schemas folder + registration of this project's types | `{{MOCKS_DIR}}/setup.js` |
| Entry point used by the app (starts the mocking_g UI on port 5588) | `{{MOCKS_DIR}}/index.js` → `const gen = require("./{{MOCKS_DIR}}")` |
| Schemas | the JSON file in the folder passed to `gen.schemas.setPath(...)` in `setup.js` (default `{{MOCKS_DIR}}/schemas/Gen.json`) |
| This project's custom types, one type per file | `{{MOCKS_DIR}}/types/<typeKey>Type.js` |
| Built-in types (read only) | `node_modules/mocking_g/types/collection/*.js` |

These are the default paths created by `npx mocking_g init-ai`. If this project has its own setup instead (a file that calls `gen.schemas.setPath(...)` / `gen.types.addTypes(...)`), use that setup and its schema file. If there are several mock projects, list them here (project folder, setup file, schema file, types file) and ask the developer which one to use when they don't say.

**Never edit anything under `node_modules/mocking_g`.** Changes there are lost on the next install.

## Schema file

Structure: `library → schema → field → field definition`.

```json
{
  "shop": {
    "order": {
      "id": { "type": "id" },
      "createdAt": { "type": "pastDate", "value": { "dateMask": "YYYY-MM-DD", "years": 2 } }
    }
  }
}
```

| key | meaning |
| --- | --- |
| `type` | required, a registered type key (built-in or custom) |
| `value` | object of parameters, keys match the type's `renderer` keys |
| `size` | if set, the field becomes an array of `size` generated items |
| `randomSize` | with `size`, array length is random between 0 and `size` |
| `prefix` / `suffix` | string concatenated to the generated value |
| `addEmpty` | 50% chance of `null` |

Nested objects are **not** supported inline. A nested object is a separate schema, referenced with `{ "type": "category", "value": { "categoryPath": "library.schema" } }`.

mocking_g loads only the **first** `.json` file it finds in the schemas folder, so keep a single schema file there.

## Type shape

```js
myType: {
  name: "my type",                 // display name in the UI
  group: "text",                   // UI grouping
  pure: true,                      // optional: hides prefix/suffix in the UI
  renderer: {                      // optional: UI inputs, stored in field.value
    min: { type: "number", placeholder: "enter min" }
  },
  generate: (el, field) => { ... } // el = field definition, field = unique path string
}
```

Supported `renderer` input types: `string`, `number`, `array`, `autocomplete`, `autocompleteArray`. On bad input, `generate` **returns** an error string; it doesn't throw. `gen.types.addTypes(...)` silently overwrites existing keys, including built-in ones.

## Generate without starting the server

`require("mocking_g")` starts a server. To check a schema, load the generator directly and apply `setup.js`:

```bash
node -e "const gen=require('mocking_g/generator/generator');gen.types.addTypes(require('mocking_g/types/collection/categoryTypes')(gen));require('./{{MOCKS_DIR}}/setup')(gen);console.log(JSON.stringify(gen.generate('<library>.<schema>',3),null,2))"
```

## Rules

- Keep the schema file as valid JSON with 2-space indentation. Never overwrite or remove an existing schema without the developer's approval.
- A running mocking_g server must be restarted to see changes in the schema file or new types.

## Skills

- Developer pastes an object / asks to add a mock → `mocking-g-object-to-schema` skill.
- No existing type fits, or the developer asks for a new type → `mocking-g-create-type` skill.
