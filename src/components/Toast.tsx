import { useStore } from '../data/store'

export default function Toast() {
  const { toast } = useStore()
  return (
    <div className="toast-slot" role="status" aria-live="polite">
      {toast && <div className="toast ink">{toast}</div>}
    </div>
  )
}
