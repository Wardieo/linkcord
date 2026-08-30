export function ConsentScreen({ onShare, busy, error }: { onShare: () => void; busy: boolean; error: string }) {
  return <div className="consent-panel panel">
    <div className="pin" aria-hidden="true">+</div><div className="eyebrow">Private request</div><h1 className="consent-title">Location request</h1>
    <p className="consent-copy">Someone has requested your current browser location. It will only be shared with the person who sent you this link, after you give permission.</p>
    {error && <p className="error-message">{error}</p>}
    <button className="primary-button wide" onClick={onShare} disabled={busy}>{busy ? 'Finding your precise location...' : 'Share My Location'}</button>
    <div className="privacy-note"><strong>Your choice matters.</strong> This is a one-time location share. We do not track you continuously, and the request expires after 30 minutes. For the most precise result, enable Precise Location and GPS/location services on your phone. You can close this page or deny the browser prompt at any time.</div>
  </div>
}
