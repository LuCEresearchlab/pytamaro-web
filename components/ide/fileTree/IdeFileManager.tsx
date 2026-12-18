import { Folder } from '@mui/icons-material';
import { Box, Stack } from '@mui/material';
import { SimpleTreeView } from '@mui/x-tree-view/SimpleTreeView';
import { TreeItem } from '@mui/x-tree-view/TreeItem';
import { useConfirm } from 'material-ui-confirm';
import {
  MouseEvent,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ExecutorContext } from '../../../src/execution/executorContext';
import useLocalTranslation from '../../../src/localStorage/useLocalTranslation';
import { fileIcon } from './FileTreeIcons';
import FileTreeMenu, { type MenuTarget } from './FileTreeMenu';
import FileTreeMoveDialog, { type MoveTarget } from './FileTreeMoveDialog';
import FileTreeRow from './FileTreeRow';
import FileTreeToolbar from './FileTreeToolbar';
import InlineNameInput from './InlineNameInput';
import useFileDropzone from './useFileDropzone';
import {
  ancestorFolderIds,
  buildFileForest,
  folderItemId,
  folderItemIds,
  folderPathOf,
  joinPath,
  parentPath,
  TreeEdit,
} from './utils';

export type IdeFileManagerProps = {
  fileNames: readonly string[];
  folderNames: readonly string[];
  binaryFileNames: readonly string[];
  activeFile: string;
  onOpenFile: (path: string) => void;
  onDownloadFile: (path: string) => void;
  onAddFile: (path: string) => boolean;
  onAddFolder: (path: string) => boolean;
  onRenameFile: (oldPath: string, newPath: string) => boolean;
  onRenameFolder: (oldPath: string, newPath: string) => boolean;
  onDeleteFile: (path: string) => void;
  onDeleteFolder: (path: string) => void;
  /**
   * Called when files from the user's device are dropped onto the tree.
   * `folder` is the path of the folder they were dropped on ('' for the root).
   */
  onUploadFiles: (files: File[], folder: string) => void;
  /** Whether the workspace files have loaded; the tree is hidden until then. */
  loaded: boolean;
  /** Downloads all workspace files as a zip archive. */
  onDownloadZip: () => void;
  /** Imports files from a zip archive chosen by the user. */
  onUploadZip: () => void;
};

function suppressContextMenu(event: MouseEvent): void {
  event.preventDefault();
}

/**
 * The file manager sidebar of the IDE. Files and folders can be created at the
 * root through the header buttons or inside any folder (through its hover
 * actions).
 */
export default function IdeFileManager({
  fileNames,
  folderNames,
  binaryFileNames,
  activeFile,
  onOpenFile,
  onDownloadFile,
  onAddFile,
  onAddFolder,
  onRenameFile,
  onRenameFolder,
  onDeleteFile,
  onDeleteFolder,
  onUploadFiles,
  loaded,
  onDownloadZip,
  onUploadZip,
}: IdeFileManagerProps) {
  const { t } = useLocalTranslation(['ide', 'common']);
  const confirm = useConfirm();
  const [edit, setEdit] = useState<TreeEdit | null>(null);
  // The name currently typed into the inline input, for the row's icon.
  const [draftName, setDraftName] = useState<string>('');
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  // The row whose actions menu is open, null when it is closed.
  const [menuTarget, setMenuTarget] = useState<MenuTarget | null>(null);
  // The one move dialog's target, null when the dialog is closed.
  const [moveTarget, setMoveTarget] = useState<MoveTarget | null>(null);

  // Do not allow to edit the project workspace while we're running code.
  const { executorState } = useContext(ExecutorContext);
  const [workspaceActionsDisabled, setWorkspaceActionsDisabled] =
    useState(true);
  useEffect(
    () => setWorkspaceActionsDisabled(executorState.type === 'executing'),
    [executorState],
  );

  const dropZone = useFileDropzone(onUploadFiles);
  const { dropTarget } = dropZone;

  const forest = useMemo(
    () => buildFileForest(fileNames, folderNames),
    [fileNames, folderNames],
  );
  const folderIds = useMemo(() => folderItemIds(forest), [forest]);
  const binaryFiles = useMemo(
    () => new Set(binaryFileNames),
    [binaryFileNames],
  );
  const expandedSet = useMemo(() => new Set(expandedItems), [expandedItems]);

  // A folder is expanded when it first appears (e.g., as soon as the first
  // file inside it exists). Later changes to the tree must not touch folders
  // that were already known, so that explicitly collapsed ones stay collapsed.
  const knownFoldersRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const known = knownFoldersRef.current;
    const appeared = folderIds.filter((itemId) => !known.has(itemId));
    knownFoldersRef.current = new Set(folderIds);
    if (appeared.length > 0) {
      setExpandedItems((previous) => {
        const alreadyOpen = new Set(previous);
        const toOpen = appeared.filter((itemId) => !alreadyOpen.has(itemId));
        return toOpen.length === 0 ? previous : [...previous, ...toOpen];
      });
    }
  }, [folderIds]);

  const startCreate = (kind: 'file' | 'folder', parent: string) => {
    setExpandedItems((previous) => {
      const alreadyOpen = new Set(previous);
      const toOpen = ancestorFolderIds(parent).filter(
        (itemId) => !alreadyOpen.has(itemId),
      );
      return toOpen.length === 0 ? previous : [...previous, ...toOpen];
    });
    setMenuTarget(null);
    setDraftName('');
    setEdit({ mode: 'create', kind, parent });
  };

  const openMenu = (anchor: HTMLElement, path: string, isFolder: boolean) => {
    // Clicking the same anchor twice closes the menu instead of reopening it.
    setMenuTarget(
      menuTarget?.anchor === anchor ? null : { anchor, path, isFolder },
    );
  };

  const closeMenu = () => setMenuTarget(null);

  const collapseAll = () => setExpandedItems([]);
  const expandAll = () => setExpandedItems(folderIds);

  const askDelete = (path: string, isFolder: boolean) => {
    closeMenu();
    confirm({
      title: t('delete.confirm.title'),
      description: t('delete.confirm.warning', { name: path }),
      confirmationText: t(isFolder ? 'delete.folder' : 'delete.file'),
      cancellationText: t('common:confirmCancel'),
    }).then(({ confirmed }) => {
      if (confirmed) {
        (isFolder ? onDeleteFolder : onDeleteFile)(path);
      }
    });
  };

  const renderCreateRow = (kind: 'file' | 'folder', parent: string) => (
    <TreeItem
      key={`__new-${kind}__`}
      itemId={`__new-${kind}__:${parent}`}
      slots={{ icon: kind === 'file' ? fileIcon(draftName, false) : Folder }}
      label={
        <Stack sx={{ width: '100%' }} onClick={(e) => e.stopPropagation()}>
          <InlineNameInput
            placeholder={t(kind === 'file' ? 'name.file' : 'name.folder')}
            onNameChange={setDraftName}
            onSubmit={(name) => {
              const created = (kind === 'file' ? onAddFile : onAddFolder)(
                joinPath(parent, name),
              );
              if (created) {
                setEdit(null);
              }
              return created;
            }}
            onCancel={() => setEdit(null)}
          />
        </Stack>
      }
    />
  );

  /** The creation row, if the user is currently creating inside `parent`. */
  const createRowFor = (parent: string): ReactNode =>
    edit?.mode === 'create' && edit.parent === parent
      ? renderCreateRow(edit.kind, parent)
      : null;

  const onStartRename = (path: string) => {
    closeMenu();
    setDraftName(path);
    setEdit({ mode: 'rename', path });
  };

  const startMove = (path: string, isFolder: boolean) => {
    closeMenu();
    // Open the move dialog
    setMoveTarget({ path, isFolder });
  };

  const renameAndEndEdit = (
    oldPath: string,
    newPath: string,
    isFolder: boolean,
  ): boolean => {
    const renamed = isFolder
      ? onRenameFolder(oldPath, newPath)
      : onRenameFile(oldPath, newPath);
    if (renamed) {
      setEdit(null);
      setMoveTarget(null);
    }
    return renamed;
  };

  const [selectedFolder, setSelectedFolder] = useState('');
  useEffect(() => {
    // Selecting a folder highlights its own id.
    // For highlighted files, we select their parent.
    setSelectedFolder(folderPathOf(activeFile) ?? parentPath(activeFile));
  }, [activeFile]);

  return (
    <Box
      onContextMenu={suppressContextMenu}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'auto',
        paddingX: 1,
      }}
    >
      <FileTreeToolbar
        selectedFolder={selectedFolder}
        disabled={workspaceActionsDisabled}
        onCreateFile={(parent) => startCreate('file', parent)}
        onCreateFolder={(parent) => startCreate('folder', parent)}
        onPickFiles={dropZone.pickFiles}
        onDownloadZip={onDownloadZip}
        onUploadZip={onUploadZip}
        allFoldersCollapsed={expandedItems.length === 0}
        onCollapseAll={collapseAll}
        onExpandAll={expandAll}
      />
      {loaded && (
        <Box
          data-testid='file-tree-dropzone'
          onContextMenu={suppressContextMenu}
          onDragEnter={dropZone.dragEvents.onDragEnter}
          onDragOver={dropZone.dragEvents.onDragOver}
          onDragLeave={dropZone.dragEvents.onDragLeave}
          onDrop={dropZone.dragEvents.onDrop}
          onClick={() => setSelectedFolder('')}
          sx={{
            flex: 1,
            borderRadius: 1,
            // The whole zone is the target when files are dragged over the root.
            outline: (theme) =>
              dropTarget === ''
                ? `1px dashed ${theme.palette.primary.main}`
                : 'none',
            outlineOffset: -1,
            backgroundColor: dropTarget === '' ? 'action.hover' : 'transparent',
          }}
        >
          <SimpleTreeView
            selectedItems={activeFile}
            expandedItems={expandedItems}
            onExpandedItemsChange={(_, itemIds) => setExpandedItems(itemIds)}
            onSelectedItemsChange={(e, itemId) => {
              if (itemId === null) {
                return;
              }
              const folder = folderPathOf(itemId);
              if (folder === null) {
                onOpenFile(itemId);
              } else {
                setSelectedFolder(folder);
              }
              e?.stopPropagation();
            }}
            data-testid='file-tree'
          >
            {forest.map((node) => (
              <FileTreeRow
                key={node.type === 'file' ? node.path : folderItemId(node.path)}
                node={node}
                binaryFiles={binaryFiles}
                edit={edit}
                draftName={draftName}
                menuTarget={menuTarget}
                onDraftNameChange={setDraftName}
                onClearEdit={() => setEdit(null)}
                onRename={renameAndEndEdit}
                onOpenMenu={openMenu}
                onOpenFile={onOpenFile}
                disabled={workspaceActionsDisabled}
                expandedItems={expandedSet}
                dropTarget={dropTarget}
                createRowFor={createRowFor}
              />
            ))}
            {createRowFor('')}
          </SimpleTreeView>
        </Box>
      )}
      <FileTreeMenu
        target={menuTarget}
        onCloseMenu={closeMenu}
        onDownload={onDownloadFile}
        onStartRename={onStartRename}
        onStartCreate={startCreate}
        onStartMove={startMove}
        onDelete={askDelete}
        workspaceActionsDisabled={workspaceActionsDisabled}
      />
      <FileTreeMoveDialog
        target={moveTarget}
        onClose={() => setMoveTarget(null)}
        forest={forest}
        onMove={renameAndEndEdit}
        disabled={workspaceActionsDisabled}
      />
      <input
        ref={dropZone.fileInputRef}
        type='file'
        multiple
        hidden
        onChange={dropZone.onFilesChosen}
      />
    </Box>
  );
}
