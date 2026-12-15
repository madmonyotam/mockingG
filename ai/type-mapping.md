# Type mapping reference

Choose a type by looking at **both** the key name and the example value. Verified against the built-in types in mocking_g's `types/collection/*.js`. Shared by the repository skills and the package-user skills.
If several rows could apply, or the key and the value point to different types, ask the developer.

## Known pitfalls

- `numberMin`, `numberMax`, `numberBetween`, `float`, `rangedNumbers` and `alphaNumeric` check params with `!value.x`. A param of `0` (or `""`) returns `"missing property ..."`. Never write `0` for these params. For a range starting at 0, use `min: 1`, `fixedNumber`, or a new type.
- `fixedValue` / `fixedNumber` have the same issue: `false`, `0` and `""` don't work. Use `false`, `nullValue`, `emptyArray`, `emptyObject`, or a new type.
- `fixedValue` returns the value as-is, so it can hold any JSON value, not just strings.
- `float` and `numberBetween` both require `min` and `max`.
- `numberBetween` returns an integer in `[min, max)` (max excluded).
- `serialId` starts from 0 for every `generate` call.
- `prefix`/`suffix` turn the value into a string (for example `prefix: "$"` + number → `"$42"`).
- `city` vs `imageCity`: `city` returns a city **name**. `imageCity` returns a city **image URL**. Never use `city` for an image and never use `imageCity` for a city name. See the `city` rows below for how to choose.
- Date types need `value` with `years` (`futureDate`, `pastDate`) or `days` (`recentDate`), otherwise they return an error string. Without `dateMask`, moment's default ISO format is used.

## Key / value → type

| key looks like | value looks like | type | `value` |
| --- | --- | --- | --- |
| `id`, `uuid`, `*Id` | UUID string | `id` | – |
| `id`, `*Id` | sequential integer (1, 2, 3...) | `serialId` | – |
| `id`, `code`, `token`, `sku` | random letters+digits | `alphaNumeric` | `{ "count": <length> }` |
| `firstName`, `name` (person) | first name | `firstName` | – |
| `lastName`, `surname` | last name | `lastName` | – |
| `fullName`, `name` (person) | "First Last" | `fullName` | – |
| `username`, `userName`, `login` | handle | `userName` | – |
| `email`, `mail` | email | `email` | – |
| `phone`, `mobile`, `tel` | digits with separators | `formatNumber` | `{ "format": "<example with digits replaced by #>" }`, e.g. `"05#-###-####"` |
| `url`, `website`, `link` | `http(s)://...` | `url` | – |
| `domain`, `host` | `example.com` | `domain` | – |
| `ip`, `ipAddress` | IPv4 | `ip` | – |
| `ip`, `ipv6` | IPv6 | `ipv6` | – |
| `userAgent` | UA string | `userAgent` | – |
| `protocol` | `http` / `https` | `protocol` | – |
| `avatar`, `profileImage` | image URL | `avatar` | – |
| `image`, `photo`, `picture`, `thumbnail` | image URL | `image` (or a themed image type: `imageCity`, `people`, `food`, `nature`, `animals`, `business`, `fashion`, `sports`, `technics`, `transport`, `nightlife`, `abstract`; these return lorempixel URLs) | – |
| `country` | country name | `country` | – |
| `city`, `town`, `*City` | city name (**default**: always assume a city name unless there are clear image signs, see the next row) | `city` (always prefer it for city names) | – |
| `cityImage`, `cityPhoto`, `*City*` with image words | image URL (`http...`, `.jpg`/`.png`, image size like `640/480` or `640x480`), or the key/instruction mentions image/photo/picture/thumbnail/width/height | `imageCity` (not `city`, which returns a name). Don't create a new city image type, `imageCity` already exists | – |
| `zip`, `zipCode`, `postalCode` | US-style postal code where both `12345` and `12345-6789` are fine | `zipCode` (returns either form at random) | – |
| `zip`, `zipCode`, `postalCode` | a fixed format (always 5 digits, 7 digits...) | `formatNumber` | `{ "format": "#####" }` (one `#` per digit, keep separators) |
| `street`, `streetName`, `address` | street name | `streetName` | – |
| `street`, `address` | street + house number (`"Herzl 5"`) | `streetName` + ask whether the number matters (if it does, a new type) | – |
| `lat`, `latitude` | number -90..90 | `latitude` | – |
| `lng`, `lon`, `longitude` | number -180..180 | `longitude` | – |
| `company`, `companyName`, `employer` | company | `company` | – |
| `jobTitle`, `title`, `position`, `role` (job) | free-text job title ("Senior Engineer") | `jobTitle` (if `role` is a short code like `admin`/`viewer`, use the closed-set `fromArray` row) | – |
| `account`, `accountNumber` | 8 digits | `account` | – |
| `accountName` | e.g. "Savings Account" | `accountName` | – |
| `currency`, `currencyCode` | `USD` | `currencyCode` | – |
| `currencyName` | `US Dollar` | `currencyName` | – |
| `currencySymbol` | `$` | `currencySymbol` | – |
| `month` | month name | `month` | – |
| `weekday`, `day` | weekday name | `weekday` | – |
| `birthDate`, `createdAt`, `updatedAt`, `*Date`, `*At` | date in the past | `pastDate` | `{ "dateMask": <mask>, "years": <n> }` |
| `lastLogin`, `lastSeen`, recent activity | date in the last days | `recentDate` | `{ "dateMask": <mask>, "days": <n> }` (default `30`) |
| `expiresAt`, `dueDate`, `deadline`, `*Date` | date in the future | `futureDate` | `{ "dateMask": <mask>, "years": <n> }` |
| `is*`, `has*`, `enabled`, `active` | `true` / `false` | `boolean` | – |
| any | always the same value (version, constant) | `fixedValue` / `fixedNumber` / `true` / `false` / `nullValue` | `{ "fixed value": <v> }` / `{ "fixed number": <n> }` |
| any | `null` | ask: is the field always null, or sometimes empty? → `nullValue`, or the real type + `addEmpty: true` | – |
| `age`, `count`, `quantity`, `amount` (integer) | integer | `numberBetween` | `{ "min": <n>, "max": <n> }`, a reasonable range around the example |
| `price`, `amount`, `rating`, `score` (decimal) | decimal number | `float` | `{ "min", "max", "decimal": <digits after dot> }` |
| any number with no clear meaning | integer | `number` | – |
| `status`, `state`, `type`, `gender`, `category`, `level`, `priority` | one of a small closed set | `fromArray` | `{ "dataSet": [<values>] }`, ask for the full set if only one example is given |
| `title`, `subject`, `label` (text) | short sentence | `sentence` | `{ "words": <word count> }` |
| `description`, `bio`, `body`, `content` | paragraph | `paragraph` | `{ "sentences": <n> }` |
| `notes`, multi-line text | lines separated by `\n` | `textLines` | `{ "lines": <n> }` |
| `tag`, `keyword`, a single word | one word | `word` (random dictionary words, can be odd like "Philippines"; for realistic tags prefer `fromArray` with a list) | – |

## Date mask (moment format)

| example | `dateMask` |
| --- | --- |
| `2024-03-15` | `YYYY-MM-DD` |
| `15-03-2024` | `DD-MM-YYYY` |
| `15/03/2024` | `DD/MM/YYYY` |
| `03/15/2024` | `MM/DD/YYYY` |
| `2024-03-15T10:20:30Z` | `YYYY-MM-DDTHH:mm:ss[Z]` (local time with a literal `Z`, so the shape matches but it isn't real UTC) |
| `2024-03-15T10:20:30.123Z` | `YYYY-MM-DDTHH:mm:ss.SSS[Z]` |
| `2024-03-15 10:20` | `YYYY-MM-DD HH:mm` |
| `1710497430000` (epoch ms) | `x` (moment returns a string, ask the developer if it must be a number) |
| `1710497430` (epoch s) | `X` (string, same note) |

When the day and month order is ambiguous (for example `03/04/2024`), ask.

## Prefix / suffix

If the example value is a known type wrapped in constant text, use the type with `prefix`/`suffix`. For example `"$120"` → `numberBetween` + `prefix: "$"`, `"USR-1234"` → `numberBetween` `{min: 1000, max: 10000}` + `prefix: "USR-"`. The result is a string. Don't do this if the original value was a number.

## Arrays

| example | field definition |
| --- | --- |
| array of primitives (`["a", "b"]`) | the item's type + `"size": <example length>`, add `"randomSize": true` if the length should vary |
| array of objects | `category` with `{ "categoryPath": "lib.schema", "amount": <n> }`, where the item object is its own schema |
| empty array `[]` | ask about the item shape. If it should always be empty → `emptyArray` |

Items are generated independently, so `fromArray` + `size` can repeat values (`["red", "red"]`). If the items must be unique, say so in the report, or create a new type if the developer needs it.

## Nested objects

Each nested object becomes its own schema in the same library, referenced with `category`. Look for an existing schema first (see the skill).
An empty object `{}` → `emptyObject` (unless the developer says otherwise).
