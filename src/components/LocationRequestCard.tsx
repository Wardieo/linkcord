import { useEffect, useState } from 'react'
import type { LocationRequest, LocationShare } from '../lib/location'
import { getAppUrl } from '../lib/location'
import { LocationResult } from './LocationResult'

function remaining(expiresAt: string) { return Math.max(0, new Date(expiresAt).getTime() - Date.now()) }
export function LocationRequestCard({ request, share, onCancel }: { request: LocationRequest; share?: LocationShare; onCancel: () => void }) {
  const [time, setTime] = useState(remaining(request.expires_at))
  const [copied, setCopied] = useState(false)
  useEffect(() => { const timer = window.setInterval(() => setTime(remaining(request.expires_at)), 1000); return () => window.clearInterval(timer) }, [request.expires_at])
  const expired = time === 0 && request.status === 'pending'
  const minutes = Math.floor(time / 60000).toString().padStart(2, '0'); const seconds = Math.floor(time / 1000 % 60).toString().padStart(2, '0')
  const link = `${getAppUrl()}/location/${request.token}`
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }
  return <article className="request-card panel">
    {share ? <LocationResult share={share} /> : <><div className="card-top"><div><div className="eyebrow">Location link</div><h2 className="card-title">Friend's location</h2></div><span className={`status-pill ${expired ? 'expired' : request.status}`}>{expired ? 'Expired' : request.status === 'pending' ? 'Waiting' : request.status}</span></div>
      <p className="detail-label">Send this private link to your friend</p><div className="link-box">{link}</div>
      <div className="button-row"><button className="secondary-button" onClick={copyLink} aria-live="polite">{copied ? '✓ Link copied' : 'Copy link'}</button>{navigator.share && <button className="secondary-button" onClick={() => navigator.share({ title: 'Share your location', url: link })}>Share</button>}</div>
      <div className="metadata"><div>Expires in<strong>{expired ? 'Expired' : `${minutes}:${seconds}`}</strong></div><div>Created<strong>{new Date(request.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</strong></div></div>
      {request.status === 'pending' && !expired && <button className="danger-button" onClick={onCancel}>Cancel request</button>}</>}
  </article>
}
