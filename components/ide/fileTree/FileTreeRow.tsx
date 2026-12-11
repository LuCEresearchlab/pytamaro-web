import { MoreVert } from '@mui/icons-material';
import { Box, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { TreeItem } from '@mui/x-tree-view';
import type { MouseEvent as ReactMouseEvent, ReactNode } from 'react';
import useLocalTranslation from '../../../src/localStorage/useLocalTranslation';
import theme from '../../../src/theme';
import { fileIcon, folderIcon } from './FileTreeIcons';
import { type MenuTarget } from './FileTreeMenu';
import InlineNameInput from './InlineNameInput';
import { FileTreeNode, folderItemId, parentPath, TreeEdit } from './utils';

const ROW_NAME_SX = {
  ...theme.typography.body1,
  flexGrow: 1,
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

const ROW_CONTENT_SX = {
  '& .MuiTreeItem-content': {
    display: 'flex',
    alignItems: 'center',
  },
  '& .MuiTreeItem-label': {
    display: 'flex',
    alignItems: 'center',
    minWidth: 0,
  },
};

const ROW_LABEL_SX = {
  alignItems: 'center',
  gap: 1,
  width: '100%',
  '& .tree-actions': { visibility: 'hidden' },
  '&:is(:hover, :focus-visible, :has(:focus-visible)) .tree-actions': {
    visibility: 'visible',
  },
};

const DROP_TARGET_SX = {
  '& > .MuiTreeItem-content': {
    backgroundColor: 'action.hover',
    outline: (theme: { palette: { primary: { main: string } } }) =>
      `1px dashed ${theme.palette.primary.main}`,
    outlineOffset: -1,
  },
};

export type TreeNodeRowProps = {
  node: FileTreeNode;
  binaryFiles: Set<string>;
  /** The item ids of every expanded folder; a set, for O(1) row lookups. */
  expandedItems: ReadonlySet<string>;
  dropTarget: string | null;
  createRowFor: (parent: string) => ReactNode;
  edit: TreeEdit | null;
  draftName: string;
  menuTarget: MenuTarget | null;
  onDraftNameChange: (name: string) => void;
  onClearEdit: () => void;
  onOpenFile: (path: string) => void;
  onRename: (oldPath: string, newPath: string, isFolder: boolean) => boolean;
  onOpenMenu: (anchor: HTMLElement, path: string, isFolder: boolean) => void;
  disabled: boolean;
};

/**
 * Children live inside their parent's DOM, so without the stopPropagation a
 * parent folder would open its own menu over the one that was asked for.
 */
function contextMenuHandler(
  onOpenMenu: (anchor: HTMLElement, path: string, isFolder: boolean) => void,
  path: string,
  isFolder: boolean,
): (event: ReactMouseEvent<HTMLElement>) => void {
  return (event) => {
    event.preventDefault();
    event.stopPropagation();
    onOpenMenu(event.currentTarget, path, isFolder);
  };
}

function RowLabel({
  sourcePath,
  isFolder,
  displayName,
  placeholder,
  isRenaming,
  menuTarget,
  onOpenMenu,
  onDraftNameChange,
  onRename,
  onClearEdit,
  disabled: workspaceActionsDisabled,
}: {
  sourcePath: string;
  isFolder: boolean;
  isRenaming: boolean;
  displayName: string;
  placeholder: string;
  menuTarget: MenuTarget | null;
  onOpenMenu: (anchor: HTMLElement, path: string, isFolder: boolean) => void;
  onDraftNameChange: (name: string) => void;
  onRename: (newPath: string) => boolean;
  onClearEdit: () => void;
  disabled: boolean;
}) {
  const { t } = useLocalTranslation(['ide', 'common']);
  return (
    <Stack direction='row' sx={ROW_LABEL_SX}>
      {isRenaming ? (
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <InlineNameInput
            initialName={sourcePath}
            placeholder={placeholder}
            onNameChange={onDraftNameChange}
            onSubmit={(newPath) => {
              if (newPath === sourcePath || onRename(newPath)) {
                onClearEdit();
                return true;
              }
              return false;
            }}
            onCancel={onClearEdit}
          />
        </Box>
      ) : (
        <Typography
          sx={ROW_NAME_SX}
          style={{
            userSelect: 'none',
          }}
        >
          {displayName}
        </Typography>
      )}

      {isRenaming ? undefined : (
        <Box
          sx={{
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <Tooltip arrow title={t('moreActions')}>
            <IconButton
              className='tree-actions'
              size='small'
              aria-label={t('moreActions')}
              aria-expanded={
                menuTarget !== null &&
                menuTarget.path === sourcePath &&
                menuTarget.isFolder === isFolder
              }
              disabled={workspaceActionsDisabled}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onOpenMenu(event.currentTarget, sourcePath, isFolder);
              }}
            >
              <MoreVert fontSize='small' />
            </IconButton>
          </Tooltip>
        </Box>
      )}
    </Stack>
  );
}

export default function FileTreeRow({
  node,
  binaryFiles,
  expandedItems,
  dropTarget,
  createRowFor,
  edit,
  draftName,
  menuTarget,
  onDraftNameChange,
  onClearEdit,
  onOpenFile,
  onRename,
  onOpenMenu,
  disabled,
}: TreeNodeRowProps) {
  const { t } = useLocalTranslation(['ide', 'common']);
  const { path } = node;
  const isFolder = node.type === 'folder';
  const itemId = isFolder ? folderItemId(path) : path;
  const isRenaming = edit?.mode === 'rename' && edit.path === path;
  const isDropTarget = isFolder && dropTarget === path;

  return (
    <TreeItem
      itemId={itemId}
      slots={{
        icon: isFolder
          ? folderIcon(itemId, expandedItems)
          : fileIcon(isRenaming ? draftName : path, binaryFiles.has(path)),
      }}
      sx={isDropTarget ? [ROW_CONTENT_SX, DROP_TARGET_SX] : ROW_CONTENT_SX}
      onContextMenu={contextMenuHandler(onOpenMenu, path, isFolder)}
      data-drop-folder={isFolder ? path : parentPath(path)}
      onClick={
        isFolder
          ? undefined // Retains default behavior
          : () => {
              if (!isRenaming) {
                onOpenFile(path);
              }
            }
      }
      label={
        <RowLabel
          sourcePath={path}
          isFolder={isFolder}
          isRenaming={isRenaming}
          displayName={node.name}
          placeholder={t(isFolder ? 'name.folder' : 'name.file')}
          menuTarget={menuTarget}
          onOpenMenu={onOpenMenu}
          onDraftNameChange={onDraftNameChange}
          onRename={(newPath) => onRename(path, newPath, isFolder)}
          onClearEdit={onClearEdit}
          disabled={disabled}
        />
      }
    >
      {isFolder && (
        <>
          {createRowFor(path)}
          {node.children.map((child) => (
            <FileTreeRow
              key={child.path}
              node={child}
              binaryFiles={binaryFiles}
              expandedItems={expandedItems}
              dropTarget={dropTarget}
              createRowFor={createRowFor}
              edit={edit}
              draftName={draftName}
              menuTarget={menuTarget}
              onDraftNameChange={onDraftNameChange}
              onClearEdit={onClearEdit}
              onOpenFile={onOpenFile}
              onRename={onRename}
              onOpenMenu={onOpenMenu}
              disabled={disabled}
            />
          ))}
        </>
      )}
    </TreeItem>
  );
}
