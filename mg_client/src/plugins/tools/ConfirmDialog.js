import React from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button
} from "@material-ui/core";

import * as access from "plugins/access";

function ConfirmDialog({
  open,
  title = "Are you sure?",
  message,
  confirmText = "Delete",
  cancelText = "Cancel",
  onConfirm,
  onCancel
}) {
  const stop = e => e.stopPropagation();

  return (
    <Dialog open={open} onClose={onCancel} onClick={stop} maxWidth={"xs"} fullWidth>
      <DialogTitle style={{ color: access.color("texts.secondary") }}>
        {title}
      </DialogTitle>
      {message && (
        <DialogContent>
          <DialogContentText>{message}</DialogContentText>
        </DialogContent>
      )}
      <DialogActions>
        <Button onClick={onCancel}>{cancelText}</Button>
        <Button
          onClick={onConfirm}
          autoFocus
          variant={"contained"}
          style={{
            background: access.color("backgrounds.primary"),
            color: access.color("texts.primary")
          }}
        >
          {confirmText}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default ConfirmDialog;
