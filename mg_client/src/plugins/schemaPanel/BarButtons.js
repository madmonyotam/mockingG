import React from "react";
import PropTypes from "prop-types";

import * as access from "plugins/access";

import styled from "styled-components";
import { Tooltip } from "@material-ui/core";
import Row from "plugins/Layouts/Row";
import FileDownloader from "plugins/tools/FileDownloader";
import CopyToClipBoard from "plugins/tools/CopyToClipBoard";

import IconButton from "plugins/icons/IconButton";

const ButtonsCont = styled(Row)`
  padding-left: 10px;
`;

function BarButtons({ content, filename, url }) {
  const CopyButton = () => {
    return (
      <Tooltip title="Copy JSON to clipboard" placement="top" arrow>
        <span>
          <CopyToClipBoard content={content}>
            <IconButton
              aria-label="Copy JSON to clipboard"
              icon={access.icon("schemaPanel.copy")}
              color={access.color("bottomBar.fg")}
              iconPadding={8}
              iconSize={18}
            />
          </CopyToClipBoard>
        </span>
      </Tooltip>
    );
  };

  const DownloadButton = () => {
    return (
      <Tooltip title="Download as JSON file" placement="top" arrow>
        <span>
          <FileDownloader
            content={content}
            fileName={filename}
            fileExtension={"json"}
          >
            <IconButton
              aria-label="Download as JSON file"
              icon={access.icon("schemaPanel.download")}
              color={access.color("bottomBar.fg")}
              iconPadding={8}
              iconSize={18}
            />
          </FileDownloader>
        </span>
      </Tooltip>
    );
  };

  const CopyUrlButton = () => {
    return (
      <Tooltip
        title={
          <>
            <div>Copy API URL</div>
            <div>{url}</div>
          </>
        }
        placement="top"
        arrow
      >
        <span>
          <CopyToClipBoard content={url}>
            <IconButton
              aria-label="Copy API URL"
              icon={access.icon("schemaPanel.copyUrl")}
              color={access.color("bottomBar.fg")}
              iconPadding={8}
              iconSize={18}
            />
          </CopyToClipBoard>
        </span>
      </Tooltip>
    );
  };

  return (
    <ButtonsCont>
      <CopyButton />
      <DownloadButton />
      {url && <CopyUrlButton />}
    </ButtonsCont>
  );
}

CopyToClipBoard.propsTypes = {
  content: PropTypes.object.isRequired,
  filename: PropTypes.string,
};

CopyToClipBoard.defaultProps = {
  filename: "file",
};

export default BarButtons;
