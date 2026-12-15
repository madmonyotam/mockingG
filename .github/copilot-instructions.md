# mockingG – Copilot instructions

mockingG (`mocking_g`) generates mock data from JSON schemas. Schemas are built from **types**.

## Schemas – `schemas/projects/Gen.json`

Structure: `library → schema → field → field definition`.

```json
{
  "examples": {
    "person": {
      "uuid": { "type": "id" },
      "birthDate": { "type": "pastDate", "value": { "dateMask": "DD-MM-YYYY", "years": 50 } }
    }
  }
}
```

Field definition keys (handled by `generator/generator.js`):

| key | meaning |
| --- | --- |
| `type` | required, a registered type key |
| `value` | object of parameters, keys match the type's `renderer` keys |
| `size` | if set, the field becomes an array of `size` generated items |
| `randomSize` | with `size`, array length is random between 0 and `size` |
| `prefix` / `suffix` | string concatenated to the generated value |
| `addEmpty` | 50% chance of `null` |

Nested objects are **not** supported inline. A nested object is a separate schema in the same library, referenced with the `category` type: `{ "type": "category", "value": { "categoryPath": "library.schema" } }`.

## Types – `types/collection/*.js`

A type is an entry in an exported object:

```js
myType: {
  name: "my type",                 // display name in the UI
  group: "text",                   // UI grouping
  pure: true,                      // optional: hides prefix/suffix in the UI
  renderer: {                      // optional: UI inputs, stored in field.value
    min: { type: "number", placeholder: translate("enter min") }
  },
  generate: (el, field) => { ... } // el = field definition, field = unique path string
}
```

- Supported `renderer` input types: `string`, `number`, `array`, `autocomplete`, `autocompleteArray`.
- On bad input, `generate` **returns** an error string using `translate(...)` from `translate/getTranslate.js`. It doesn't throw.
- Types are registered in `generator/generator.js` with `require` + `types.addTypes(...)`. Types that need the `gen` instance (`category`, `categoryGroup`, `categoryGroupOrder`, `fromArray`, `fromArraySerial` in `categoryTypes.js`) are a factory registered in `index.js`, so they don't exist when only `generator/generator.js` is required.
- `addTypes` silently overwrites keys that already exist, so type keys must be unique across all collections.

## Rules

- Do not change generator, schema or UI logic to add mocks. Adding a new type file and registering it is allowed.
- Every **new** type goes in its **own** file under `types/collection/`. Don't add new types to existing collection files.
- Keep `Gen.json` as valid JSON with 2-space indentation. Never overwrite or remove an existing schema without the developer's approval.
- `Gen.json` is loaded with `require`, so a running server must be restarted to see changes made to the file.
- `generator/generator.js` and `index.js` use CRLF line endings. Keep them when you edit those files.
- Run tests with `npm test`. Note: `schemas/schemas.test.js` and `generator/generator.test.js` write test libraries into `schemas/projects/Gen.json`. When `Gen.json` has changes that aren't committed, run only the relevant test file (`npx jest <path>`) or back up `Gen.json` first and restore it afterwards.

## Skills

- Developer pastes an object / asks to add a mock to GEN → use the `object-to-gen-schema` skill.
- No existing type fits, or the developer asks for a new type → use the `create-gen-type` skill.

## Package-user AI files (`ai/`, `bin/mocking_g.js`)

`ai/` holds the instructions and skills that `npx mocking_g init-ai` copies into projects that install the package (`{{MOCKS_DIR}}` is replaced with the user's mocks folder). `ai/type-mapping.md` is shared by those skills and this repository's `object-to-gen-schema` skill. When types change, update it once. Test the command with `npx jest bin/mocking_g.test.js`.
