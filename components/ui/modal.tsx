'use client'

import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

/** Accessible dialog built on <dialog> (focus trap and Esc handled by the browser). */
export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`m-auto w-[calc(100%-2rem)] rounded-2xl border border-app-line bg-app-raised p-0 text-app-text shadow-2xl backdrop:bg-black/50 ${wide ? 'max-w-2xl' : 'max-w-md'}`}
    >
      {open && (
        <div className="p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <h2 className="text-lg font-semibold">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 rounded-lg p-1.5 text-app-muted hover:bg-app-hover hover:text-app-text">
              <X className="h-4 w-4" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  text,
  confirmLabel,
  danger,
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  text: string
  confirmLabel: string
  danger?: boolean
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm leading-relaxed text-app-muted">{text}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="d-btn py-2">Cancel</button>
        <button
          type="button"
          onClick={() => {
            onConfirm()
            onClose()
          }}
          className={danger ? 'inline-flex items-center rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700' : 'd-btn-primary py-2'}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

export const fieldClass =
  'mt-1.5 block w-full rounded-lg border border-app-line bg-app-card px-3 py-2 text-sm text-app-text outline-none transition placeholder:text-app-muted focus:border-accent focus:ring-3 focus:ring-accent/20'
