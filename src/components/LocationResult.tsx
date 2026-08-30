import { googleMapsUrl, type LocationShare } from '../lib/location'

export function LocationResult({ share }: { share: LocationShare }) {
  return <div>
    <div className="card-top"><div><div className="eyebrow">Live result</div><h2>Location received</h2></div><span className="status-pill shared">Shared</span></div>
    <div className="result-list">
      <div><small>Latitude</small><strong>{share.latitude.toFixed(6)}</strong></div>
      <div><small>Longitude</small><strong>{share.longitude.toFixed(6)}</strong></div>
      <div><small>Accuracy</small><strong>{Math.round(share.accuracy)} m</strong></div>
    </div>
    <p className="detail-label">Received {new Date(share.shared_at).toLocaleString()}</p><a className="secondary-button map-button" href={googleMapsUrl(share.latitude, share.longitude)} target="_blank" rel="noreferrer">Open in Google Maps</a>
  </div>
}
