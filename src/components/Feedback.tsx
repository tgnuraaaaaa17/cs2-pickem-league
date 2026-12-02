import type { ReactNode } from 'react'

export function LoadingState({ label }: { label: string }) {
  return <div className="page-loader" role="status" aria-live="polite">{label}</div>
}

export function FeedbackBanner({ tone = 'info', children }: { tone?: 'info' | 'error' | 'success'; children: ReactNode }) {
  const className = tone === 'error' ? 'auth-notice form-error' : tone === 'success' ? 'feedback-success' : 'auth-notice'
  return <div className={className} role={tone === 'error' ? 'alert' : 'status'}>{children}</div>
}
