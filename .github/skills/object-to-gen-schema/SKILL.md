---
name: object-to-gen-schema
description: Turn an example object/JSON that the developer pastes in chat into a mockingG schema in schemas/projects/Gen.json, choosing a type for every field. Use when the developer pastes an object and asks to add it as a mock, add it to GEN, create a schema from it, or make mocks like it.
---

# Object → GEN schema

Goal: the developer pastes an example object and gets a schema in `schemas/projects/Gen.json` that generates data shaped like it, with as few questions as possible.

Read `.github/copilot-instructions.md` (schema/type structure) and `ai/type-mapping.md` (how to choose a type; shared with the package-user skills in `ai/`) before you start.

## 1. Collect context

1. Read `schemas/projects/Gen.json`: which libraries and schemas exist.
2. List the registered type keys: every key in the objects exported from `types/collection/*.js` (including types created earlier in their own files). Never use a type key that doesn't exist.
3. Read the developer's message for **explicit instructions** (for example "status should be one of active/blocked", "price between 10 and 500", "address is the existing `shop.address`"). Instructions always win over your own inference.

## 2. Target library and schema name

- If the developer didn't say which library and schema name to use, **ask**. Suggest: an existing library that fits + a camelCase schema name based on the object.
- If `library.schema` already exists, ask: overwrite, merge (add new fields only), or choose a different name.
- Write a new library if the developer asks for one.

## 3. Map every field

For each top-level key, in this order:

1. **Developer instruction** for this field → follow it.
2. **Key name + value** → match a row in `ai/type-mapping.md`. Infer `value` parameters from the example (date mask, number range, decimal digits, word count, phone format).
3. **Closed set of values** (status, role, type...) → `fromArray` with `dataSet`. If only one example value is given and the set isn't obvious, ask for the full list.
4. **Uncertain** (the key and value disagree, more than one type fits, unclear range/meaning) → put it on the questions list. Don't guess silently.
5. **No type fits** → put it on the questions list with a proposal: "no existing type generates X, should I create a new type `<key>`?". If approved, use the `create-gen-type` skill and then use the new type.

Nested values:

- **Nested object** → look for an existing schema that matches. Compare the nested object's keys with every schema in `Gen.json` (same library first, then the others); it matches when the keys are the same or almost the same.
  - Match found → `{ "type": "category", "value": { "categoryPath": "<lib>.<schema>" } }`. Mention which schema you reused.
  - No match → ask whether to create a new schema for this field (suggest a name, usually the key name). If approved, map it recursively with this same process into the same library, then reference it with `category`. If declined, ask how the developer wants the field generated (for example `fixedValue` with the object as-is).
- **Array of objects** → same matching/creation for the item object, then `category` with `"amount": <example length>`.
- **Array of primitives** → the item's type + `"size": <example length>` (add `"randomSize": true` if the developer wants a varying length).
- **Empty object/array, `null`** → see the reference, ask if unclear.

**Ask once.** Collect all the questions from this step (target, uncertain fields, new types, new nested schemas) and ask them together in one message/form with your proposed default for each. Then continue.

## 4. Write `Gen.json`

- Edit only the target library/schema (and approved nested schemas). Keep every other library/schema as it is.
- Keep the field order of the example object.
- Valid JSON, 2-space indentation, no comments.
- Only include `value`, `size`, `prefix`, `suffix`, `randomSize`, `addEmpty` when needed.

## 5. Verify

Generate a few items with all types loaded (generator + `categoryTypes`) without starting the server:

```bash
node -e "const gen=require('./generator/generator');gen.types.addTypes(require('./types/collection/categoryTypes')(gen));console.log(JSON.stringify(gen.generate('<library>.<schema>',3),null,2))"
```

Look for error strings in the output (`missing ...`, `... is not a number`, `type ... does not exist in types`, `can't find schema ...`) and for values that don't look like the example. Fix them before you report back. Pay attention to the `0` / falsy pitfalls in the reference.

## 6. Report back

Reply in the developer's language with:

- Where it was written (`library.schema`, and any new nested schemas).
- A table: `field | type | value/options | why` (one short reason, for example "key `email` + email value").
- One generated example item.
- Which fields were reused from existing schemas, and any new types created.
- A reminder: restart the mockingG server (or reload the project in the UI) to see the schema.
