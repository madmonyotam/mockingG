import React, { useEffect, useState } from "react";
import styled from "styled-components";
import { InputAdornment, TextField } from "@material-ui/core";
import SearchIcon from "@material-ui/icons/Search";

import * as access from "plugins/access";
import Column from "plugins/Layouts/Column";
import Row from "plugins/Layouts/Row";
import { get } from "plugins/requests";
import searchSchemaTree from "./schemaSearch";

const Results = styled(Column)`
  min-height: 0;
  overflow-y: auto;
  padding-bottom: 8px;
`;

const GroupHeading = styled.div`
  padding: 12px 10px 4px;
  color: ${access.color("texts.secondary")};
  font-size: 12px;
  text-transform: uppercase;
`;

const ResultButton = styled.button`
  display: flex;
  flex-direction: column;
  justify-content: center;
  width: 100%;
  min-height: 50px;
  padding: 8px 12px;
  border: 0;
  background: transparent;
  color: ${access.color("texts.secondary")};
  font: inherit;
  text-align: left;
  cursor: pointer;

  &:hover {
    background: ${access.color("backgrounds.hover")};
    color: ${access.color("texts.primary")};
  }
`;

const ResultLabel = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const ResultPath = styled.span`
  overflow: hidden;
  color: ${access.color("texts.secondary")};
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Message = styled.div`
  padding: 12px;
  color: ${access.color("texts.secondary")};
`;

const SearchField = styled(TextField)`
  && {
    margin: 0 8px;
  }

  && .MuiInputBase-root {
    background: #fff;
    color: #000;
    border-radius: 4px;
  }

  && .MuiInputAdornment-root {
    color: rgba(0, 0, 0, 0.54);
  }

  && input::placeholder {
    color: #000;
    opacity: 0.5;
  }
`;

const groups = [
  { type: "library", label: "Libraries" },
  { type: "schema", label: "Schemas" },
  { type: "field", label: "Fields" }
];

function getResultPath(result) {
  if (result.type === "schema") return result.library;
  if (result.type === "field") return `${result.library} / ${result.schema}`;
  return "";
}

function GlobalSearch({ onSelect, onSearchActive }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const searchTerm = query.trim();
    if (!searchTerm) {
      setResults([]);
      setLoading(false);
      setError("");
      return undefined;
    }

    let active = true;
    setResults([]);
    setLoading(true);
    setError("");

    const timeout = setTimeout(() => {
      get("/getAll")
        .then(response => {
          if (active) {
            setResults(searchSchemaTree(response.data.data, searchTerm));
          }
        })
        .catch(requestError => {
          if (active) {
            setError(requestError.message || "Unable to search.");
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 200);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [query]);

  const handleQueryChange = event => {
    const value = event.target.value;
    setQuery(value);
    setError("");
    onSearchActive(Boolean(value.trim()));
  };

  const handleSelect = async result => {
    try {
      await onSelect(result);
      setQuery("");
      onSearchActive(false);
    } catch (selectionError) {
      setError(selectionError.message || "Unable to open this result.");
    }
  };

  const renderResults = () => {
    if (loading) return <Message>Searching...</Message>;
    if (error) return <Message role="alert">{error}</Message>;
    if (!results.length) return <Message>No results found.</Message>;

    return groups.map(group => {
      const groupResults = results.filter(result => result.type === group.type);
      if (!groupResults.length) return null;

      return (
        <div key={group.type}>
          <GroupHeading>{group.label}</GroupHeading>
          {groupResults.map(result => (
            <ResultButton
              key={`${result.type}:${result.library}:${result.schema || ""}:${result.field || ""}`}
              type="button"
              onClick={() => handleSelect(result)}
            >
              <ResultLabel>{result.label}</ResultLabel>
              {getResultPath(result) && (
                <ResultPath>{getResultPath(result)}</ResultPath>
              )}
            </ResultButton>
          ))}
        </div>
      );
    });
  };

  return (
    <>
      <Row background={access.color("searchBar.bg")}>
        <SearchField
          aria-label="Search Libraries, Schemas, and Fields"
          fullWidth
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            )
          }}
          onChange={handleQueryChange}
          placeholder="Search libraries, schemas, fields"
          size="small"
          value={query}
          variant="outlined"
        />
      </Row>
      {query.trim() && <Results flex={1}>{renderResults()}</Results>}
    </>
  );
}

export default GlobalSearch;
