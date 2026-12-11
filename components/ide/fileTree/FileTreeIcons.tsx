import {
  Description,
  Folder,
  FolderOpen,
  InsertDriveFile,
} from '@mui/icons-material';
import { SvgIcon } from '@mui/material';
import { isPythonFileName } from '../../../src/ide/files';
import PythonSvg from '../../icons/PythonSvg';

function PythonFileIcon() {
  return (
    <SvgIcon fontSize='small'>
      <PythonSvg />
    </SvgIcon>
  );
}

/**
 * The icon the tree shows next to a file, chosen by its kind and extension.
 */
export function fileIcon(name: string, binary: boolean) {
  return binary
    ? InsertDriveFile
    : isPythonFileName(name)
      ? PythonFileIcon
      : Description;
}

/**
 * The icon the tree shows next to a folder, chosen by whether the folder is
 * open or closed.
 */
export function folderIcon(itemId: string, openFolders: ReadonlySet<string>) {
  return openFolders.has(itemId) ? FolderOpen : Folder;
}
