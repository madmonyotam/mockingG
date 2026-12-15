# GEN

## Intro

### In Short
<b>An advanced tool for creating mocked data for server and client.</b>

### In Several More Words

A very powerful and flexible framework that allows defining and generating mocked data easily and quickly. The framework is a generic one, and can be extended programmatically with new types. It is used by firstly creating a schema for our data, and then generating as many instances from that schema as needed.

## Installation

        npm i mocking_g

## Usage

- Just include the library in your project:

        const gen = require('mocking_g');

- Mocking GEN UI will run on [localhost](http://localhost:5588/mocking_G) on port 5588

- Generate your data like so:
```
const library = 'examples';
const schema = 'person';
const persons = gen.generate([library,schema], 10);
```
Or just
```
const persons = gen.generate('examples.person', 10);
```

## Terminology

* <b>Library</b> - a logical layer for separation of schemas.
* <b>Schema</b> - a JSON schema that describes our data. We can create schemas using the UI or programmatically as shown below.
* <b>Type</b> - Schemas are consisted from types. There are built-in types in the library, but we can define new types as shown below as well.

## Examples

An example for a <b>person</b> schema can be something like that: 

```
{
  "uuid": {
    "type": "id"
  },
  "firstName": {
    "type": "firstName"
  },
  "lastName": {
    "type": "lastName"
  },
  "birthDate": {
    "type": "pastDate",
    "value": {
      "dateMask": "DD-MM-YYYY",
      "years": 50
    }
  },
  "country": {
    "type": "country"
  },
  "streetName": {
    "type": "streetName"
  },
  "zipCode": {
    "type": "zipCode"
  },
  "email": {
    "type": "email"
  },
  "company": {
    "type": "company"
  },
  "jobTitle": {
    "type": "jobTitle"
  }
}
```

While the generated data can be something like this: 

```
{
    "uuid": "7f30a631-12c9-42a1-ad2d-a641b85a5647",
    "firstName": "Scot",
    "lastName": "Goodwin",
    "birthDate": "11-01-2008",
    "country": "Palau",
    "streetName": "O'Connell River",
    "zipCode": "66932-6018",
    "email": "Marlon.Marquardt@example.org",
    "company": "Altenwerth, Waelchi and Ledner",
    "jobTitle": "Lead Markets Analyst"
  }
```

## Features

* <b>Generate</b><br>

It is possible to generate data from a schema created programmatically:
```
const schema = {
    name: { type: 'firstName' },
    age: { type: 'number' }
}

const generated = gen.generate(schema, 10);
```
Or use the intuitive GEN UI and create schemas effortlessly.<br>
Then, just reference the schema and generate your data:
```
gen.generate('examples.person', 10);
```
You can set the path on which GEN will save your schemas.
In addition, GEN will use this path to load the schemas on startup.
```
gen.schemas.setPath('C:/your/path/to/folder');

```

* <b>Types</b><br>

Get existing types by:
```
gen.types.getTypes()
```
Or
```
gen.types.getTypesArrangeByGroups() // types belong in a "group"
```
You can also create your own types programmatically:
```
const myRandomNumberType = {
    randomNumber: {
        name: "Random Number",
        generate: (element) => {
            return Math.random();
        },
        group: 'new group'
    }
}

gen.types.addTypes(myRandomNumberType);
```

* <b>Libraries</b><br>

As explained earlier, libraries are just logical layers that can contain your schemas. GEN supports various CRUD operations on libraries, few of them are: 

```
gen.schemas.getAllLibraries();
gen.schemas.removeLibrary(libraryName);
gen.schemas.addLibrary(libraryName);
```

* <b>Adding mocks with Copilot (in your project)</b><br>

There are two ways to set it up. Run the command from the **repository root**, because Copilot reads `.github/` from there (in a monorepo, the repo root, not the package folder).

> **Already using mocking_g?** If your project already calls `gen.schemas.setPath(...)` and keeps its schema file somewhere else (for example `app/fe-schemas/Gen.json`), use **option 2**. Option 1 creates a new `mocks/` folder with an empty `Gen.json`, and Copilot would write new schemas there instead of into your existing file.

**Option 1: new setup.** Creates the Copilot files and a `mocks/` folder:

```
npx mocking_g init-ai
```

This creates:

```
.github/instructions/mocking-g.instructions.md   Copilot instructions for mocking_g
.github/skills/mocking-g-object-to-schema/       object → schema skill
.github/skills/mocking-g-create-type/            new type skill
mocks/setup.js        schemas folder + registration of your custom types
mocks/index.js        entry point: const gen = require('./mocks');
mocks/schemas/Gen.json
mocks/types/          your custom types, one file per type
```

Then paste an example object in Copilot chat and ask to add it as a mock:

```
Add this as shop.user:
{ "id": "3f1c...", "email": "dana@mail.com", "status": "active", "createdAt": "2024-03-15" }
status is one of active / blocked / pending
```

Copilot chooses a type for every field from its key and value, follows any instructions you give for specific fields, asks when unsure, and writes the schema to `mocks/schemas/Gen.json`. Nested objects reuse a matching existing schema (via the `category` type), or a new schema if you approve. When no type fits, it can create a new type in `mocks/types/` and register it in `mocks/setup.js` after you approve. It never changes files in `node_modules`. Restart the server to see changes in the UI.

Options: `--dir <folder>` uses a different folder instead of `mocks`, and `--force` updates the Copilot files (files in the mocks folder are never overwritten).

**Option 2: existing project.** Creates only the Copilot files (`.github/`), without the `mocks/` folder:

```
npx mocking_g init-ai --no-scaffold
```

**Then edit the copied files so they point to your folders.** They still use the default `mocks/...` paths:

| In the `.github` files | Replace with |
| --- | --- |
| `mocks/setup.js` | the file that calls `gen.schemas.setPath(...)` and `gen.types.addTypes(...)` (e.g. `app/index.js`) |
| `mocks/schemas/Gen.json` | your schema file (e.g. `app/fe-schemas/Gen.json`) |
| `mocks/types/` | where your custom types are |
| `require('./mocks/setup')(gen)` in the `node -e` check commands | your own `setPath` / `addTypes` calls (requiring a file that requires `mocking_g` starts the server) |

If the repository has several mock projects, list each one (folder, setup file, schema file, types) in `.github/instructions/mocking-g.instructions.md`. When it isn't clear which project a mock is for, Copilot lists them and asks.

Without `npx`, you can also copy the files by hand from `node_modules/mocking_g/ai/`: `instructions/mocking-g.instructions.md` → `.github/instructions/`, `skills/*/SKILL.md` → `.github/skills/*/`, and `type-mapping.md` → `.github/skills/mocking-g-object-to-schema/references/`. Then replace every `{{MOCKS_DIR}}` with your paths as above.

* <b>Adding mocks with Copilot (developing mockingG)</b><br>

This repository also has its own Copilot instructions and skills (`.github/`) for working on mockingG itself. The same chat flow writes to `schemas/projects/Gen.json`, and new types are created in their own file under `types/collection/` (with a test). The type-choosing rules are shared with the package skills in `ai/type-mapping.md`.

## CLIENT usage

- Use a standard get request

```
axios.get('http://localhost:5588/mocking_G/generate', { library: 'examples', category: 'person', amount: 5 }).then((res)=>{
    console.log(res.data);
})

```

Or directly from a url

```
http://localhost:5588/mocking_G/generate?library=examples&category=person&amount=3
```

#### Coming soon

- Docs and improvements 
