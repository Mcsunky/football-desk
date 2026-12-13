import { useEffect, useRef, useState, type MouseEvent } from 'react';

export function CopyButton({ code }: { code: string }) {
  const [label, setLabel] = useState('Copy');
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  function flash(next: 'Copied' | 'Selected') {
    if (timer.current) window.clearTimeout(timer.current);
    setLabel(next);
    timer.current = window.setTimeout(() => setLabel('Copy'), 1500);
  }

  function onCopy(event: MouseEvent<HTMLButtonElement>) {
    const button = event.currentTarget;
    const legacyCopy = () => {
      const el = button.parentElement?.querySelector('.code');
      if (!(el instanceof HTMLElement)) return false;
      const range = document.createRange();
      range.selectNodeContents(el);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      try {
        return document.execCommand('copy');
      } catch {
        return false;
      }
    };
    const finish = (copied: boolean) => flash(copied ? 'Copied' : 'Selected');
    try {
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(code).then(
          () => finish(true),
          () => finish(legacyCopy()),
        );
        return;
      }
    } catch {
      /* The selection path below still offers the code. */
    }
    finish(legacyCopy());
  }

  return (
    <button type="button" className="copy" aria-live="polite" onClick={onCopy}>
      {label}
    </button>
  );
}
