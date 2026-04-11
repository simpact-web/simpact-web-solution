import { useEffect, useRef } from 'react'

export default function Modal({ title, children, footer, onClose }) {
  const modalRef = useRef(null)

  useEffect(() => {
    // Guard: only attach if onClose is a function
    if (typeof onClose !== 'function') return

    const handleEsc = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handleEsc)

    // Focus the modal container when it mounts for accessibility
    modalRef.current?.focus()

    // Prevent body scroll while modal is open
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      window.removeEventListener('keydown', handleEsc)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose])

  const handleOverlayClick = () => {
    if (typeof onClose === 'function') onClose()
  }

  return (
    <div
      className="modal-overlay"
      onClick={handleOverlayClick}
      role="presentation"
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        ref={modalRef}
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
        style={{ outline: 'none' }}
      >
        <div className="modal-header">
          <h2 id="modal-title">{title}</h2>
          {typeof onClose === 'function' && (
            <button
              className="modal-close"
              onClick={onClose}
              aria-label="Fermer"
            >
              &times;
            </button>
          )}
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  )
}
