function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function matches(value, query) {
  return value.toLowerCase().includes(query);
}

export default function searchSchemaTree(schemas, searchTerm) {
  const query = searchTerm.trim().toLowerCase();
  if (!query || !isObject(schemas)) return [];

  const results = [];

  Object.entries(schemas).forEach(([library, categories]) => {
    if (matches(library, query)) {
      results.push({ type: "library", library, label: library });
    }

    if (!isObject(categories)) return;

    Object.entries(categories).forEach(([schema, fields]) => {
      if (matches(schema, query)) {
        results.push({ type: "schema", library, schema, label: schema });
      }

      if (!isObject(fields)) return;

      Object.keys(fields).forEach(field => {
        if (matches(field, query)) {
          results.push({ type: "field", library, schema, field, label: field });
        }
      });
    });
  });

  return results;
}
