import { useStore } from '../data/store'

export default function Toast() {
  const { toast, dismissToast } = useStore()
  return (
    <div className="toast-slot" role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className="toast ink">
          <span>{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                toast.action!.run()
                dismissToast()
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
