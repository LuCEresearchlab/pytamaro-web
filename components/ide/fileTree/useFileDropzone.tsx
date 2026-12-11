import {
  ChangeEvent,
  DragEvent,
  type RefObject,
  useRef,
  useState,
} from 'react';

/**
 * Whether a drag carries files from the user's device (and not, say, text).
 */
function isFileDrag(event: DragEvent<HTMLElement>): boolean {
  return Array.from(event.dataTransfer.types).includes('Files');
}

/**
 * The folder a drag is currently over. Folder rows are marked with their own
 * path, file rows with the path of their parent folder, so dropping onto a
 * file uploads next to it. Anywhere else means the workspace root ('').
 */
function dropFolderOf(target: EventTarget): string {
  if (!(target instanceof Element)) {
    return '';
  }
  return (
    target.closest<HTMLElement>('[data-drop-folder]')?.dataset.dropFolder ?? ''
  );
}

export type FileDropzone = {
  dropTarget: string | null;
  pickFiles: (folder: string) => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onFilesChosen: (event: ChangeEvent<HTMLInputElement>) => void;
  dragEvents: {
    onDragEnter: (event: DragEvent<HTMLElement>) => void;
    onDragOver: (event: DragEvent<HTMLElement>) => void;
    onDragLeave: (event: DragEvent<HTMLElement>) => void;
    onDrop: (event: DragEvent<HTMLElement>) => void;
  };
};

export default function useFileDropzone(
  onUploadFiles: (files: File[], folder: string) => void,
): FileDropzone {
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadFolderRef = useRef<string>('');

  // Uploads the files into `folder`, ignoring empty selections.
  const uploadFiles = (files: File[], folder: string) => {
    if (files.length > 0) {
      onUploadFiles(files, folder);
    }
  };

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    if (!isFileDrag(event)) {
      return;
    }
    // Allows dropping here; also fires repeatedly, which keeps the highlight
    // correct while the pointer moves between rows.
    event.preventDefault();
    const transfer = event.dataTransfer;
    transfer.dropEffect = 'copy';
    setDropTarget(dropFolderOf(event.target));
  };

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    // Moving between child elements also fires dragleave: only react when the
    // pointer actually leaves the drop zone.
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setDropTarget(null);
    }
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    if (!isFileDrag(event)) {
      return;
    }
    event.preventDefault();
    const folder = dropFolderOf(event.target);
    setDropTarget(null);
    // Read the items synchronously: DataTransfer is emptied after the event.
    // Dropped directories are skipped, only files are uploaded.
    const files = Array.from(event.dataTransfer.items)
      .filter(
        (item) =>
          item.kind === 'file' && item.webkitGetAsEntry()?.isDirectory !== true,
      )
      .map((item) => item.getAsFile())
      .filter((file): file is File => file !== null);
    uploadFiles(files, folder);
  };

  const pickFiles = (folder: string) => {
    uploadFolderRef.current = folder;
    fileInputRef.current?.click();
  };

  const handleFilesChosen = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    // Reset so that choosing the same file again still triggers a change.
    input.value = '';
    uploadFiles(files, uploadFolderRef.current);
  };

  return {
    dropTarget,
    pickFiles,
    fileInputRef,
    onFilesChosen: handleFilesChosen,
    dragEvents: {
      onDragEnter: handleDragOver,
      onDragOver: handleDragOver,
      onDragLeave: handleDragLeave,
      onDrop: handleDrop,
    },
  };
}
