import React, { useEffect } from 'react';

/**
 * Shared accessible modal wrapper supporting Escape key dismissal,
 * backdrop click dismissal, scroll lock, and ARIA dialog attributes.
 */
export function Modal({ open = true, onClose, ariaLabel, maxWidth = '760px', children }) {
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div className="modal-card" style={{ width: `min(100%, ${maxWidth})` }}>
        {children}
      </div>
    </div>
  );
}
