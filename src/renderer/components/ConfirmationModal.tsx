import React, { useEffect } from 'react';
import { AlertCircle, Info } from 'lucide-react';

export type ConfirmationModalType = 'alert' | 'confirm';

interface ConfirmationModalProps {
  isOpen: boolean;
  type: ConfirmationModalType;
  title?: string;
  message: string;
  onConfirm: () => void;
  onCancel?: () => void;
  confirmText?: string;
  cancelText?: string;
}

/**
 * ConfirmationModal - 비차단형 인앱 모달
 * window.alert 및 window.confirm을 대체하는 레트로 테마 모달
 */
const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  type,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = '확인',
  cancelText = '취소',
}) => {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && type === 'confirm' && onCancel) {
        onCancel();
      } else if (event.key === 'Enter') {
        onConfirm();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, type, onConfirm, onCancel]);

  if (!isOpen) return null;

  const handleBackdropClick = () => {
    if (type === 'confirm' && onCancel) {
      onCancel();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100]"
      onClick={handleBackdropClick}
    >
      <div
        className="retro-panel bg-retro-lightest w-[90%] max-w-md border-3 border-black p-6 space-y-4 text-black"
        style={{ boxShadow: '8px 8px 0 0 #000000' }}
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 pb-3 border-b-3 border-black">
          {type === 'alert' ? (
            <Info size={28} className="text-black flex-shrink-0" />
          ) : (
            <AlertCircle size={28} className="text-black flex-shrink-0" />
          )}
          <h4 className="text-base font-mono font-bold uppercase tracking-wider">
            {title || (type === 'alert' ? '알림' : '확인')}
          </h4>
        </div>

        {/* Message */}
        <div className="retro-panel-dark p-4 border-2 border-black">
          <p className="text-sm font-mono leading-relaxed text-white whitespace-pre-wrap">
            {message}
          </p>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2">
          {type === 'confirm' && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 bg-retro-white border-2 border-black text-xs font-mono font-bold uppercase hover:bg-retro-lightest transition-all"
              style={{ boxShadow: '3px 3px 0 0 #000000' }}
              onMouseDown={(e) => {
                e.currentTarget.style.boxShadow = '1px 1px 0 0 #000000';
                e.currentTarget.style.transform = 'translate(2px, 2px)';
              }}
              onMouseUp={(e) => {
                e.currentTarget.style.boxShadow = '3px 3px 0 0 #000000';
                e.currentTarget.style.transform = 'translate(0, 0)';
              }}
            >
              {cancelText}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 bg-retro-black border-2 border-black text-xs font-mono font-bold uppercase text-white hover:bg-retro-darker transition-all"
            style={{ boxShadow: '3px 3px 0 0 #000000' }}
            onMouseDown={(e) => {
              e.currentTarget.style.boxShadow = '1px 1px 0 0 #000000';
              e.currentTarget.style.transform = 'translate(2px, 2px)';
            }}
            onMouseUp={(e) => {
              e.currentTarget.style.boxShadow = '3px 3px 0 0 #000000';
              e.currentTarget.style.transform = 'translate(0, 0)';
            }}
            autoFocus
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;
