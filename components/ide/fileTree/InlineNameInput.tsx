import { Check, Clear } from '@mui/icons-material';
import { Box, IconButton, TextField } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import useLocalTranslation from '../../../src/localStorage/useLocalTranslation';

/**
 * The inline text field used both to create a new file / folder and to rename
 * an existing one.
 */
export default function InlineNameInput({
  initialName = '',
  placeholder,
  onSubmit,
  onCancel,
  onNameChange = undefined,
}: {
  initialName?: string;
  placeholder: string;
  onSubmit: (name: string) => boolean;
  onCancel: () => void;
  onNameChange?: (name: string) => void;
}) {
  const { t } = useLocalTranslation(['ide']);
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);

  const submit = () => {
    const trimmedName = name.trim();
    if (trimmedName.length === 0) {
      setError(t('name.error.empty'));
      return;
    }
    if (!onSubmit(trimmedName)) {
      setError(t('name.error.unavailable'));
    }
  };

  // Delay focus acquisition so that the menu from which the rename action
  // was triggered can be closed.
  useEffect(() => {
    const input = inputRef.current;
    if (input === null) {
      return;
    }
    const frame = requestAnimationFrame(() => {
      input.focus();
      input.select();
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Delay to avoid having the click of the menu action trigger onCancel.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const { target } = event;
      // The buttons live outside the input but inside the field, and both are
      // part of the edit: don't consider clicks on them as outside.
      if (
        target instanceof Node &&
        ((inputRef.current !== null && inputRef.current.contains(target)) ||
          (fieldRef.current !== null && fieldRef.current.contains(target)))
      ) {
        return;
      }
      onCancel();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [onCancel]);

  return (
    <Box ref={fieldRef} sx={{ display: 'flex', alignItems: 'center' }}>
      <TextField
        autoFocus
        inputRef={inputRef}
        size='small'
        type='text'
        fullWidth
        variant='standard'
        placeholder={placeholder}
        value={name}
        error={error !== null}
        helperText={error}
        sx={{ display: 'flex', flexGrow: 1, minWidth: 0 }}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => {
          setName(event.target.value);
          onNameChange?.(event.target.value);
          setError(null);
        }}
        onFocus={(event) => event.target.select()}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === 'Enter') {
            submit();
          } else if (event.key === 'Escape') {
            onCancel();
          }
        }}
      />
      <IconButton
        size='small'
        aria-label={t('rename.generic')}
        disabled={name.trim().length === 0}
        // The surrounding tree treats a click as a cancel, we need to intercept
        // the events at onMouseDown.
        onMouseDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          submit();
        }}
      >
        <Check fontSize='small' />
      </IconButton>
      <IconButton
        size='small'
        aria-label={t('confirmCancel')}
        onMouseDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onCancel();
        }}
      >
        <Clear fontSize='small' />
      </IconButton>
    </Box>
  );
}
