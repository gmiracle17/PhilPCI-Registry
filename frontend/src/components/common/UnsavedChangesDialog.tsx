import { useEffect, useId, useRef } from "react";

export function UnsavedChangesDialog({ onStay, onDiscard }: { onStay(): void; onDiscard(): void }) {
  const title = useId();
  const description = useId();
  const stay = useRef<HTMLButtonElement>(null);
  const discard = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    stay.current?.focus();
    return () => { document.body.style.overflow = overflow; previous?.focus(); };
  }, []);
  return <div className="dialog-backdrop"><section className="unsaved-dialog" role="alertdialog" aria-modal="true" aria-labelledby={title} aria-describedby={description}
    onKeyDown={(event) => {
      if (event.key === "Escape") { event.stopPropagation(); onStay(); }
      if (event.key === "Tab") {
        event.preventDefault();
        if (document.activeElement === stay.current) discard.current?.focus(); else stay.current?.focus();
      }
    }}>
    <span className="dialog-symbol" aria-hidden="true">!</span><h2 id={title}>You have unsaved changes</h2>
    <p id={description}>Keep editing to save this record, or discard your changes and continue.</p>
    <div className="dialog-actions"><button ref={discard} className="discard-button" onClick={onDiscard}>Discard changes</button><button ref={stay} className="home-primary" onClick={onStay}>Keep editing</button></div>
  </section></div>;
}
