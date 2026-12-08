"use client";

import { useFormStatus } from "react-dom";
import { createContext, useContext, useEffect, useRef, useState, useTransition } from "react";

const PendingCtx = createContext(false);

/**
 * A form for server actions that keeps what the user typed. (React resets uncontrolled fields after a
 * form action, so a validation error would wipe the form; this submits inside a transition instead.)
 * Pass resetOnOk to clear the form after a successful save (e.g. notes).
 */
export function ActionForm({ action, state, resetOnOk = false, children, onSubmit, ...rest }: Omit<React.FormHTMLAttributes<HTMLFormElement>, "action"> & { action: (fd: FormData) => unknown; state?: { ok?: string; error?: string }; resetOnOk?: boolean }) {
  const ref = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  useEffect(() => {
    if (resetOnOk && state?.ok) ref.current?.reset();
  }, [state, resetOnOk]);
  return (
    <PendingCtx.Provider value={pending}>
      <form
        ref={ref}
        {...rest}
        onSubmit={(e) => {
          onSubmit?.(e);
          if (e.defaultPrevented) return;
          e.preventDefault();
          const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
          start(async () => {
            await action(fd);
          });
        }}
      >
        {children}
      </form>
    </PendingCtx.Provider>
  );
}

/** Submit button that disables itself and shows progress while its form's action runs. */
export function SubmitButton({ children, pending, className = "adm-btn adm-btn-primary", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { pending?: string }) {
  const formStatus = useFormStatus();
  const ctxPending = useContext(PendingCtx);
  const status = { pending: formStatus.pending || ctxPending };
  return (
    <button type="submit" disabled={status.pending || rest.disabled} className={className} {...rest}>
      {status.pending ? (pending ?? "Saving…") : children}
    </button>
  );
}

/** A submit button that asks for confirmation first (for destructive or financial actions). */
export function ConfirmSubmit({ children, message, className = "adm-btn adm-btn-danger", name, value }: { children: React.ReactNode; message: string; className?: string; name?: string; value?: string }) {
  const formStatus = useFormStatus();
  const ctxPending = useContext(PendingCtx);
  const status = { pending: formStatus.pending || ctxPending };
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={status.pending}
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {status.pending ? "Working…" : children}
    </button>
  );
}

export function FormMessage({ state }: { state?: { error?: string; ok?: string } }) {
  if (!state?.error && !state?.ok) return null;
  return (
    <p role={state.error ? "alert" : "status"} className={`rounded-lg border px-3 py-2 text-[13.5px] ${state.error ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
      {state.error ?? state.ok}
    </p>
  );
}

export function PasswordInput({ id, name, autoComplete, required = true }: { id: string; name: string; autoComplete: string; required?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} name={name} type={show ? "text" : "password"} autoComplete={autoComplete} required={required} className="adm-input pr-16" />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-0 px-3 text-[12.5px] font-medium text-[#6b645a] hover:text-[#16130f]" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
        {show ? "Hide" : "Show"}
      </button>
    </div>
  );
}
