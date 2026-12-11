import { FolderOpen } from '@mui/icons-material';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import { SimpleTreeView, TreeItem } from '@mui/x-tree-view';
import { useEffect, useMemo, useState } from 'react';
import { baseName } from '../../../src/ide/files';
import useLocalTranslation from '../../../src/localStorage/useLocalTranslation';
import { folderItems, FolderNode, joinPath, type FileTreeNode } from './utils';

export type MoveTarget = {
  path: string;
  isFolder: boolean;
};

export type FileTreeMoveDialogProps = {
  target: MoveTarget | null;
  forest: FileTreeNode[];
  disabled: boolean;
  onMove: (oldPath: string, newPath: string, isFolder: boolean) => boolean;
  onClose: () => void;
};

export default function FileTreeMoveDialog({
  target,
  forest,
  disabled,
  onMove,
  onClose,
}: FileTreeMoveDialogProps) {
  const { t } = useLocalTranslation(['ide', 'common']);

  const [error, setError] = useState<string | null>(null);
  const [moveTarget, setMoveTarget] = useState<string | null>(null);

  const source = target?.path ?? '';
  const isFolder = target?.isFolder ?? false;
  const sourceName = baseName(source);

  // A shared dialog would otherwise offer the previous node's destination.
  useEffect(() => {
    setError(null);
    setMoveTarget(null);
  }, [source, isFolder]);

  const onItemSelected = (itemId: string | null) => {
    if (itemId === null) {
      setMoveTarget(null);
    } else {
      const newTarget = joinPath(itemId, sourceName);

      if (source === newTarget) {
        // Cannot move to the current location
        setError(t('move.error.no_change'));
      } else if (isFolder && newTarget.startsWith(source)) {
        // Cannot move a directory inside of itself
        setError(t('move.error.itself'));
      } else {
        setError(null);
        setMoveTarget(newTarget);
      }
    }
  };

  const folders = useMemo(
    // '' is the project root folder
    () => ['', ...folderItems(forest).map((folder) => folder.path)],
    [forest],
  );

  const moveNode = () => {
    if (moveTarget === null) {
      return;
    }
    if (!onMove(source, moveTarget, isFolder)) {
      setError(t('move.error.failure', { destination: moveTarget }));
    }
  };

  const renderNode = (node: FolderNode) => (
    <TreeItem
      key={`move_target_${node.path}`}
      itemId={node.path}
      label={node.name}
    >
      {node.children
        .filter((child) => child.type === 'folder')
        .map((child) => renderNode(child))}
    </TreeItem>
  );

  return (
    <Dialog open={target !== null && !disabled} fullWidth onClose={onClose}>
      <DialogTitle>{t('move.title', { source: sourceName })}</DialogTitle>
      <DialogContent>
        <DialogContentText>{t('move.description')}</DialogContentText>
        <SimpleTreeView
          expandedItems={folders}
          onSelectedItemsChange={(_, itemId) => onItemSelected(itemId)}
          slots={{
            collapseIcon: FolderOpen,
            endIcon: FolderOpen,
          }}
          sx={{
            marginBottom: 2,
          }}
        >
          <TreeItem key={`move_target_`} itemId={''} label={t('move.root')}>
            {forest
              .filter((node): node is FolderNode => node.type === 'folder')
              .map(renderNode)}
          </TreeItem>
        </SimpleTreeView>
        {error === null ? <></> : <Alert severity='error'>{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button autoFocus onClick={onClose}>
          {t('common:confirmCancel')}
        </Button>
        <Button onClick={moveNode} disabled={error !== null}>
          {t('move.action.generic')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
