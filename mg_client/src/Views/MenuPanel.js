import React, {
  useEffect,
  Fragment,
  useCallback,
  useRef,
  useState
} from "react";
import { useBranch } from "baobab-react/hooks";

import * as access from "plugins/access";
import styled from "styled-components";

import Column from "plugins/Layouts/Column";
import SearchBar from "plugins/menuPanel/SearchBar";
import GlobalSearch from "plugins/menuPanel/GlobalSearch";
import ListItem from "plugins/menuPanel/ListItem";
import AddRow from "plugins/menuPanel/AddRow";
import BottomBarMenu from "plugins/menuPanel/BottomBarMenu";
import Inspector from "plugins/menuPanel/inspector/Inspector";

import * as libsActions from "tree/actions/libs";
import * as catsActions from "tree/actions/cats";
import * as itemsActions from "tree/actions/items";

import { getLibraryPack } from "plugins/canvases/utils/packUtils";
import { get } from "plugins/requests";

const CollapseColumn = styled(Column)`
  min-width: 50px;
  transition: flex ${access.time("schemaPanel.collapse")}ms;
  overflow-x: hidden;
`;

// Keep this mapping stable: baobab-react recreates watchers when the mapping
// identity changes, which can drop updates made to several paths at once.
const menuBranch = {
  libs: ["libs"],
  projectName: ["projectName"],
  cats: ["cats"],
  items: ["items"],
  focus: ["focus"],
  collapse: ["collapse"]
};

function LeftPanel({ viewKey }) {
  const {
    libs,
    projectName,
    cats,
    items,
    focus,
    collapse,
    dispatch
  } = useBranch(menuBranch);
  const libraryPack = getLibraryPack();
  const [searching, setSearching] = useState(false);
  const [searchNavigationLevel, setSearchNavigationLevel] = useState(null);
  const [searchNavigationTarget, setSearchNavigationTarget] = useState(null);
  const searchScrollRequest = useRef(0);

  const stableDispatch = useCallback(dispatch, []) 

  useEffect(() => {
    get("/getAllLibraries").then(res => {
      stableDispatch(libsActions.setLibs, res.data);
    });
  }, [stableDispatch]);

  const RenderList = () => {
    

    const getListOf = () => {
      if (searchNavigationLevel) return searchNavigationLevel;

      let listOf = "libs";
      if(focus.lib){
        listOf = "cats";
      }
      if(focus.cat){
        listOf = "items";
      }
      if(focus.item){
        listOf = "inspector";
      }
    
      return listOf;
    }

    const handleClickOnLib = label => {
      setSearchNavigationLevel(null);
      setSearchNavigationTarget(null);
      dispatch(libsActions.getCategoriesFromLibrary, label);
      libraryPack.onLibrarySelected(label);
    };

    const handleClickOnCat = label => {
      setSearchNavigationLevel(null);
      setSearchNavigationTarget(null);
      dispatch(catsActions.getItemsFromCategory, label);
      libraryPack.onCategorySelected(focus.lib, label);
      dispatch(catsActions.setKey, { newKey: "showSchema", schemaName: label });
    };

    const handleClickOnItem = label => {
      setSearchNavigationLevel(null);
      setSearchNavigationTarget(null);
      dispatch(itemsActions.setItemToFocus, label);
    };

    const handleRemoveLib = label => {
      dispatch(libsActions.removeLib, label);
      libraryPack.onRemoveLibrary(label);
    };

    const handleRemoveCat = label => {
      dispatch(catsActions.removeCategory, label);
      libraryPack.onRemoveCategory(focus.lib, label);
    };

    const handleRemoveItem = label => {
      dispatch(itemsActions.removeItem, label);
      libraryPack.onRemoveItem(focus.lib, focus.cat, label);
    };

    const handleEditLib = (oldName, newName) => {
      dispatch(libsActions.editLib, { oldName, newName });
      libraryPack.onEditLibrary(oldName, newName);
    };

    const handleEditCat = (oldName, newName) => {
      dispatch(catsActions.editCategory, { oldName, newName });
      libraryPack.onEditCategory(focus.lib, oldName, newName);
    };

    const handleEditItem = (oldName, newName) => {
      dispatch(itemsActions.editItem, { oldName, newName });
      libraryPack.onEditItem(focus.lib, focus.cat, oldName, newName);
    }

    switch (getListOf()) {
      case "libs":
        return libs.map(label => (
          <ListItem
            key={label}
            label={label}
            handleRowClick={handleClickOnLib}
            handleRemove={handleRemoveLib}
            handleEdit={handleEditLib}
          />
        ));
      case "cats":
        return cats.map(label => (
          <ListItem
            key={label}
            parent={focus.lib}
            label={label}
            scrollIntoView={
              searchNavigationTarget &&
              searchNavigationTarget.level === "cats" &&
              searchNavigationTarget.label === label
            }
            scrollRequestId={
              searchNavigationTarget && searchNavigationTarget.requestId
            }
            handleRowClick={handleClickOnCat}
            handleRemove={handleRemoveCat}
            handleEdit={handleEditCat}
          />
        ));
      case "items":
        return Object.keys(items).map(label => (
          <ListItem
            key={label}
            parent={focus.cat}
            label={label}
            scrollIntoView={
              searchNavigationTarget &&
              searchNavigationTarget.level === "items" &&
              searchNavigationTarget.label === label
            }
            scrollRequestId={
              searchNavigationTarget && searchNavigationTarget.requestId
            }
            handleRowClick={handleClickOnItem}
            handleRemove={handleRemoveItem}
            handleEdit={handleEditItem}
          />
        ));
      case "inspector":
        return <Inspector item={items[focus.item]} />
      default:
        return null;
    }
  };

  const RenderAddRow = () => {
    let addTo = !focus.lib ? "libs" : "cats";
    if (focus.lib) {
      addTo = !focus.cat ? "cats" : "items";
    }
    if (searchNavigationLevel) addTo = searchNavigationLevel;

    const handleAddLib = value => {
      value = value.trim();
      dispatch(libsActions.addLib, value);
      libraryPack.onAddLibrary(value);
    };

    const handleAddCat = value => {
      value = value.trim();
      dispatch(catsActions.addCategory, value);
      libraryPack.onAddCategory(focus.lib, value);
    };

    const handleAddItem = value => {
      value = value.trim();
      libraryPack.onAddItem(focus.lib,focus.cat, value);
      dispatch(itemsActions.addItem, value);
    };

    switch (addTo) {
      case "libs":
        return (
          <AddRow
            label={access.translate("Add Library")}
            handleAdd={handleAddLib}
          />
        );
      case "cats":
        return (
          <AddRow
            label={access.translate("Add Schema")}
            handleAdd={handleAddCat}
          />
        );
      case "items":
        return (
          <AddRow
            label={access.translate("Add Field")}
            handleAdd={handleAddItem}
          />
        );
      default:
        return;
    }
  };

  const handleBack = () => {
    const { lib, cat, item } = focus;
    setSearchNavigationLevel(null);
    setSearchNavigationTarget(null);

    if(item) {
      dispatch(itemsActions.setItemToFocus, null);
    } else if (cat) {
      dispatch(catsActions.setCatToFocus, null);
      libraryPack.onBack(lib);
    } else if (lib) {
      dispatch(libsActions.setLibToFocus, null);
      libraryPack.onBack();
    }
  };

  const handleHome = () => {
    setSearchNavigationLevel(null);
    setSearchNavigationTarget(null);
    dispatch(tree => tree.set("focus", { lib: null, cat: null, item: null }));
    libraryPack.onBack();
  };

  const handleSearchActive = useCallback(active => {
    setSearching(active);
  }, []);

  const navigateToSearchResult = useCallback(async result => {
    const categoriesResponse = await get("/getCategoriesFromLibrary", {
      library: result.library
    });

    dispatch(libsActions.setLibToFocus, result.library);
    dispatch(catsActions.setCats, categoriesResponse.data);
    dispatch(catsActions.setCatToFocus, null);
    dispatch(itemsActions.setItemToFocus, null);
    libraryPack.onLibrarySelected(result.library);

    if (result.type === "library") {
      setSearchNavigationLevel(null);
      setSearchNavigationTarget(null);
      return;
    }

    const schemaResponse = await get("/getSchema", {
      library: result.library,
      category: result.schema
    });

    dispatch(itemsActions.setItems, schemaResponse.data);
    dispatch(catsActions.setCatToFocus, result.schema);
    dispatch(catsActions.generateFromCat, result.schema);
    dispatch(catsActions.setKey, {
      newKey: "showSchema",
      schemaName: result.schema
    });

    const level = result.type === "schema" ? "cats" : "items";
    setSearchNavigationLevel(level);
    setSearchNavigationTarget({
      level,
      label: result.type === "schema" ? result.schema : result.field,
      requestId: ++searchScrollRequest.current
    });

    if (result.type === "field") {
      dispatch(itemsActions.setSelected, result.field);
    }
  }, [dispatch, libraryPack]);

  const getLabel = () => {
    const { lib, cat } = focus;
    if (lib && cat) return `${lib} - ${cat}`;
    if (lib) return lib;
    return projectName;
  };

  const getFlex = () => {
    if (collapse) {
      return access.dim("flexCollapse.leftPanel");
    }

    return access.dim("flexViews.leftPanel");
  };

  const zIndex = access.dim("zIndexViews.leftPanel");
  const flex = getFlex();
  const label = getLabel();

  const renderContent = () => {
    if (collapse) {
      return (
        <Fragment>
          <CollapseColumn
            flex={1}
            background={access.color("bottomBar.bg")}
          ></CollapseColumn>
        </Fragment>
      );
    }

    return (
      <Fragment>
        <RenderAddRow />
        <Column flex={1}>
          <RenderList />
        </Column>
      </Fragment>
    );
  };

  return (
    <CollapseColumn
      flex={flex}
      zIndex={zIndex}
      background={access.color("menuPanel.bg")}
    >
      <SearchBar label={label} nested={focus.lib} onBack={handleBack} onHome={handleHome} />
      <GlobalSearch
        onSearchActive={handleSearchActive}
        onSelect={navigateToSearchResult}
      />
      {!searching && renderContent()}
      <BottomBarMenu viewKey={viewKey} />
    </CollapseColumn>
  );
}

export default LeftPanel;
