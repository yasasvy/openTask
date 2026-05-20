import { useEffect, type RefObject } from 'react'

type UseKeyboardShortcutsOptions = {
  isModalOpen: boolean
  searchInputRef: RefObject<HTMLInputElement | null>
  closeModal: () => void
  submitModal: () => void
  toggleTheme: () => void
  undoLastAction: () => void
  redoLastAction: () => void
  onOpenCreate: () => void
}

export function useKeyboardShortcuts({
  isModalOpen,
  searchInputRef,
  closeModal,
  submitModal,
  toggleTheme,
  undoLastAction,
  redoLastAction,
  onOpenCreate,
}: UseKeyboardShortcutsOptions) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented) {
        return
      }

      const target = event.target
      const isFormField =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement

      if (event.key === 'Escape' && isModalOpen) {
        event.preventDefault()
        closeModal()
        return
      }

      const isModifierPressed = event.metaKey || event.ctrlKey

      if (isModifierPressed && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
        searchInputRef.current?.select()
        return
      }

      if (isModalOpen && isModifierPressed && event.key === 'Enter') {
        event.preventDefault()
        submitModal()
        return
      }

      if (isModifierPressed && event.shiftKey && event.key.toLowerCase() === 'l') {
        event.preventDefault()
        toggleTheme()
        return
      }

      if (isFormField) {
        return
      }

      if (isModifierPressed && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) {
          redoLastAction()
        } else {
          undoLastAction()
        }
        return
      }

      if (!isModalOpen && event.key.toLowerCase() === 'n') {
        event.preventDefault()
        onOpenCreate()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [closeModal, isModalOpen, onOpenCreate, redoLastAction, searchInputRef, submitModal, toggleTheme, undoLastAction])
}