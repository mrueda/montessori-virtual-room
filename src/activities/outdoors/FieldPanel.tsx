import { useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { RotateCcw, X } from "lucide-react";
import "./field.css";

export function FieldPanel({
  title,
  onClose,
  reset,
  children,
  flat,
  controls,
  guide,
  tools,
}: {
  tools?: ReactNode;
  title: string;
  onClose: () => void;
  reset: () => void;
  children: ReactNode;
  flat?: boolean;
  controls: ReactNode;
  guide: ReactNode;
}) {
  const panel = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = panel.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return createPortal(
    <dialog
      className={"field-work" + (flat ? " lightweight" : "")}
      aria-label={title}
      ref={panel}
      onKeyDown={(e) => e.stopPropagation()}
      onCancel={onClose}
    >
      <div className="field-bar">
        <strong>{title}</strong>
        {tools}
        <button onClick={reset} title="Start again" aria-label="Start again">
          <RotateCcw />
        </button>
        <button
          onClick={onClose}
          title="Close"
          aria-label={flat ? "Back to classroom" : "Return to schoolyard"}
        >
          <X />
        </button>
      </div>
      <div className="field-content">
        {controls}
        {children}
        <details className="field-note">
          <summary>For parents and guides</summary>
          {guide}
        </details>
      </div>
    </dialog>,
    document.body,
  );
}
