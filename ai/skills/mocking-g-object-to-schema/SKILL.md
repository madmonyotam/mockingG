---
name: mocking-g-object-to-schema
description: Turn an example object/JSON that the developer pastes in chat into a mocking_g schema in this project's schema file, choosing a type for every field. Use when the developer pastes an object and asks to add it as a mock, add it to GEN / mocking_g, create a mock schema from it, or make mocks like it.
---

# Object → mocking_g schema

Goal: the developer pastes an example object and gets a schema in this project's mocking_g schema file that generates data shaped like it, with as few questions as possible.

Read `.github/instructions/mocking-g.instructions.md` (where things are, schema/type structure) and `references/type-mapping.md` next to this file (how to choose a type) before you start.

## 0. Find the setup

1. Open `{{MOCKS_DIR}}/setup.js`. The folder passed to `gen.schemas.setPath(...)` holds the schema file (default `{{MOCKS_DIR}}/schemas/Gen.json`).
2. If `{{MOCKS_DIR}}/setup.js` doesn't exist, search the project for `schemas.setPath(` and `types.addTypes(` and use what you find. A relative `setPath` folder is relative to the folder the server runs from (usually the folder of that file's `package.json`).
3. If you find more than one setup (several `setup.js` files, several `schemas.setPath(` calls, or several projects listed in `.github/instructions/mocking-g.instructions.md`) and the developer didn't say which one, list them (project folder + schema file) and **ask which project the mock is for**. Don't guess. Add this question to the questions of step 3.
4. If there's no setup at all, stop and suggest running `npx mocking_g init-ai`, which creates `{{MOCKS_DIR}}/`. Don't write schemas into `node_modules`.

## 1. Collect context

1. Read the schema file: which libraries and schemas exist.
2. List the available type keys:
   - built-in: every key in the objects exported from `node_modules/mocking_g/types/collection/*.js` (read only);
   - custom: every key in `{{MOCKS_DIR}}/types/*.js` (or the project's own types files) that is registered in the setup.
   Never use a type key that doesn't exist.
3. Read the developer's message for **explicit instructions** (for example "status should be one of active/blocked", "price between 10 and 500", "address is the existing `shop.address`"). Instructions always win over your own inference.

## 2. Target library and schema name

- If the developer didn't say which library and schema name to use, **ask**. Suggest: an existing library that fits + a camelCase schema name based on the object.
- If `library.schema` already exists, ask: overwrite, merge (add new fields only), or choose a different name.

## 3. Map every field

For each top-level key, in this order:

1. **Developer instruction** for this field → follow it.
2. **Key name + value** → match a row in `references/type-mapping.md`. Infer `value` parameters from the example (date mask, number range, decimal digits, word count, phone format).
3. **Closed set of values** (status, role, type...) → `fromArray` with `dataSet`. If only one example value is given and the set isn't obvious, ask for the full list.
4. **Uncertain** (the key and value disagree, more than one type fits, unclear range/meaning) → put it on the questions list. Don't guess silently.
5. **No type fits** → put it on the questions list with a proposal: "no existing type generates X, should I create a new type `<key>`?". If approved, use the `mocking-g-create-type` skill and then use the new type.

Nested values:

- **Nested object** → look for an existing schema that matches. Compare the nested object's keys with every schema in the schema file (same library first, then the others); it matches when the keys are the same or almost the same.
  - Match found → `{ "type": "category", "value": { "categoryPath": "<lib>.<schema>" } }`. Mention which schema you reused.
  - No match → ask whether to create a new schema for this field (suggest a name, usually the key name). If approved, map it recursively with this same process into the same library, then reference it with `category`. If declined, ask how the developer wants the field generated (for example `fixedValue` with the object as-is).
- **Array of objects** → same matching/creation for the item object, then `category` with `"amount": <example length>`.
- **Array of primitives** → the item's type + `"size": <example length>` (add `"randomSize": true` if the developer wants a varying length).
- **Empty object/array, `null`** → see the reference, ask if unclear.

**Ask once.** Collect all the questions from this step (which project if there are several, target, uncertain fields, new types, new nested schemas) and ask them together in one message/form with your proposed default for each. Then continue.

## 4. Write the schema file

- Edit only the target library/schema (and approved nested schemas). Keep every other library/schema as it is.
- Keep the field order of the example object.
- Valid JSON, 2-space indentation, no comments.
- Only include `value`, `size`, `prefix`, `suffix`, `randomSize`, `addEmpty` when needed.

## 5. Verify

Generate a few items without starting the server (built-in types + `categoryTypes` + this project's setup):

```bash
node -e "const gen=require('mocking_g/generator/generator');gen.types.addTypes(require('mocking_g/types/collection/categoryTypes')(gen));require('./{{MOCKS_DIR}}/setup')(gen);console.log(JSON.stringify(gen.generate('<library>.<schema>',3),null,2))"
```

If the setup isn't in `{{MOCKS_DIR}}/setup.js`, replace that part with the project's own `setPath` / `addTypes` calls.

Look for error strings in the output (`missing ...`, `... is not a number`, `type ... does not exist in types`, `can't find schema ...`) and for values that don't look like the example. Fix them before you report back. Pay attention to the `0` / falsy pitfalls in the reference.

## 6. Report back

Reply in the developer's language with:

- Where it was written (file, `library.schema`, and any new nested schemas).
- A table: `field | type | value/options | why` (one short reason, for example "key `email` + email value").
- One generated example item.
- Which fields were reused from existing schemas, and any new types created.
- Usage: `const gen = require("./{{MOCKS_DIR}}"); gen.generate("<library>.<schema>", 10);`
- A reminder: restart the mocking_g server to see the schema in the UI.
