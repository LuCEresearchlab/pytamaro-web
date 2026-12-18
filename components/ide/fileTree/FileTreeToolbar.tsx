import {
  Archive,
  CreateNewFolderOutlined,
  MoreHoriz,
  NoteAddOutlined,
  Unarchive,
  UnfoldLess,
  UnfoldMore,
  UploadFileOutlined,
} from '@mui/icons-material';
import {
  Box,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
} from '@mui/material';
import { useState, type MouseEvent, type ReactElement } from 'react';
import useLocalTranslation from '../../../src/localStorage/useLocalTranslation';
import SidebarTitle from '../../sidebar/SidebarTitle';

export type FileTreeToolbarProps = {
  disabled: boolean;
  selectedFolder: string;
  onCreateFile: (parent: string) => void;
  onCreateFolder: (parent: string) => void;
  onPickFiles: (folder: string) => void;
  onDownloadZip: () => void;
  onUploadZip: () => void;
  allFoldersCollapsed: boolean;
  onCollapseAll: () => void;
  onExpandAll: () => void;
};

/**
 * The file manager's header: its title, the two quick-create buttons, and a
 * popup that hides the three device and zip actions that would otherwise
 * crowd the bar.
 */
export default function FileTreeToolbar({
  disabled,
  selectedFolder,
  onCreateFile,
  onCreateFolder,
  onPickFiles,
  onDownloadZip,
  onUploadZip,
  allFoldersCollapsed,
  onCollapseAll,
  onExpandAll,
}: FileTreeToolbarProps) {
  const { t } = useLocalTranslation(['ide']);

  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

  const closeAndThen = (action: () => void) => (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setMenuAnchor(null);
    action();
  };

  const action = (
    label: string,
    icon: ReactElement,
    onClick: () => void,
    testId?: string,
  ) => (
    <Tooltip arrow title={label}>
      <IconButton
        size='small'
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        data-testid={testId}
      >
        {icon}
      </IconButton>
    </Tooltip>
  );

  const menuItem = (
    id: string,
    label: string,
    icon: ReactElement,
    action: () => void,
  ) => (
    <MenuItem
      aria-label={label}
      data-testid={id}
      onClick={closeAndThen(action)}
    >
      <ListItemIcon>{icon}</ListItemIcon>
      <ListItemText>{label}</ListItemText>
    </MenuItem>
  );

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 0.5,
        paddingX: 1,
        paddingTop: 1,
      }}
    >
      <SidebarTitle sx={{ paddingBottom: 0 }}>{t('fileManager')}</SidebarTitle>
      <Stack direction='row' sx={{ flexWrap: 'wrap' }}>
        {action(
          t('addEmptyFile'),
          <NoteAddOutlined fontSize='small' />,
          () => onCreateFile(selectedFolder),
          'new-file-button',
        )}
        {action(
          t('addFolder'),
          <CreateNewFolderOutlined fontSize='small' />,
          () => onCreateFolder(selectedFolder),
          'new-folder-button',
        )}
        <Tooltip arrow title={t('moreActions')}>
          <IconButton
            size='small'
            aria-label={t('moreActions')}
            aria-expanded={menuAnchor !== null}
            disabled={disabled}
            onClick={(event) =>
              setMenuAnchor(menuAnchor === null ? event.currentTarget : null)
            }
            data-testid='more-actions-button'
          >
            <MoreHoriz fontSize='small' />
          </IconButton>
        </Tooltip>
      </Stack>
      <Menu
        open={menuAnchor !== null}
        anchorEl={menuAnchor}
        onClose={() => setMenuAnchor(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {menuItem(
          'upload-file-button',
          t('addFileFromDevice'),
          <UploadFileOutlined fontSize='small' />,
          () => onPickFiles(selectedFolder),
        )}
        <Divider sx={{ my: 0.5 }} />
        {menuItem(
          'download-zip-button',
          t('downloadFilesAsZip'),
          <Archive fontSize='small' />,
          onDownloadZip,
        )}
        {menuItem(
          'upload-zip-button',
          t('uploadFilesFromZip'),
          <Unarchive fontSize='small' />,
          onUploadZip,
        )}
        <Divider sx={{ my: 0.5 }} />
        {menuItem(
          'expand-collapse-button',
          allFoldersCollapsed ? t('expandAll') : t('collapseAll'),
          allFoldersCollapsed ? (
            <UnfoldMore fontSize='small' />
          ) : (
            <UnfoldLess fontSize='small' />
          ),
          allFoldersCollapsed ? onExpandAll : onCollapseAll,
        )}
      </Menu>
    </Box>
  );
}
