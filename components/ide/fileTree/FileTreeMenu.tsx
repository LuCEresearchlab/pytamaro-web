import {
  CreateNewFolderOutlined,
  DeleteOutlined,
  Download,
  DriveFileMoveOutlined,
  DriveFileRenameOutline,
  NoteAddOutlined,
} from '@mui/icons-material';
import {
  Divider,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Menu,
  MenuItem,
} from '@mui/material';
import { useEffect, useState, type MouseEvent, type ReactElement } from 'react';
import { baseName } from '../../../src/ide/files';
import useLocalTranslation from '../../../src/localStorage/useLocalTranslation';
import theme from '../../../src/theme';

export type MenuTarget = {
  anchor: HTMLElement;
  path: string;
  isFolder: boolean;
};

export type FileTreeMenuProps = {
  target: MenuTarget | null;
  onCloseMenu: () => void;
  onDownload: (path: string) => void;
  onStartRename: (path: string) => void;
  onStartCreate: (kind: 'file' | 'folder', parent: string) => void;
  onStartMove: (path: string, isFolder: boolean) => void;
  onDelete: (path: string, isFolder: boolean) => void;
  workspaceActionsDisabled: boolean;
};

export default function FileTreeMenu({
  target,
  onCloseMenu,
  onDownload,
  onStartRename,
  onStartCreate,
  onStartMove,
  onDelete,
  workspaceActionsDisabled,
}: FileTreeMenuProps) {
  const { t } = useLocalTranslation(['ide', 'common']);

  // Held back from the parent's `target` on purpose: nulling the anchor while
  // the menu is still fading out makes it re-anchor to the document, which
  // shows up as a jump to the top of the page for a brief moment.
  const [openTarget, setOpenTarget] = useState<MenuTarget | null>(null);
  useEffect(() => setOpenTarget(target), [target]);

  const closeAndThen = (action: () => void) => (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    onCloseMenu();
    action();
  };

  const item = (label: string, icon: ReactElement, action: () => void) => (
    <MenuItem
      aria-label={label}
      disabled={workspaceActionsDisabled}
      onClick={closeAndThen(action)}
    >
      <ListItemIcon>{icon}</ListItemIcon>
      <ListItemText>{label}</ListItemText>
    </MenuItem>
  );

  // Without the anchor a closed menu still owns a portal and a stray paper.
  if (target === null && openTarget === null) {
    return null;
  }

  return (
    <Menu
      open={target !== null}
      anchorEl={openTarget?.anchor ?? null}
      onClose={onCloseMenu}
      anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      transformOrigin={{ vertical: 'top', horizontal: 'right' }}
    >
      {target && (
        <ListSubheader
          sx={{
            color: theme.pytamaro.palette.blue,
            lineHeight: 1.5,
            userSelect: 'none',
            marginBottom: 1,
          }}
        >
          {baseName(target.path)}
        </ListSubheader>
      )}
      {openTarget === null ? (
        <></>
      ) : openTarget.isFolder ? (
        <>
          {item(t('addEmptyFile'), <NoteAddOutlined fontSize='small' />, () =>
            onStartCreate('file', openTarget.path),
          )}
          {item(
            t('addFolder'),
            <CreateNewFolderOutlined fontSize='small' />,
            () => onStartCreate('folder', openTarget.path),
          )}
          <Divider sx={{ my: 0.5 }} />
          {item(
            t('rename.folder'),
            <DriveFileRenameOutline fontSize='small' />,
            () => onStartRename(openTarget.path),
          )}
          {item(
            t('move.action.folder'),
            <DriveFileMoveOutlined fontSize='small' />,
            () => onStartMove(openTarget.path, true),
          )}
          {item(t('delete.folder'), <DeleteOutlined fontSize='small' />, () =>
            onDelete(openTarget.path, true),
          )}
        </>
      ) : (
        <>
          {item(t('downloadFile'), <Download fontSize='small' />, () =>
            onDownload(openTarget.path),
          )}
          {item(
            t('rename.file'),
            <DriveFileRenameOutline fontSize='small' />,
            () => onStartRename(openTarget.path),
          )}
          {item(
            t('move.action.file'),
            <DriveFileMoveOutlined fontSize='small' />,
            () => onStartMove(openTarget.path, false),
          )}
          {item(t('delete.file'), <DeleteOutlined fontSize='small' />, () =>
            onDelete(openTarget.path, false),
          )}
        </>
      )}
    </Menu>
  );
}
