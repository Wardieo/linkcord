import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LocationRequestCard } from "../components/LocationRequestCard";
import {
  createSecureToken,
  getOwnerSecret,
  type LocationRequest,
  type LocationShare,
} from "../lib/location";
import {
  isSupabaseConfigured,
  supabase,
  supabaseConfigurationMessage,
} from "../lib/supabase";

export function Dashboard() {
  const ownerSecret = getOwnerSecret();
  const [requests, setRequests] = useState<LocationRequest[]>([]);
  const [shares, setShares] = useState<Record<string, LocationShare>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function load() {
    if (!isSupabaseConfigured) {
      setError(supabaseConfigurationMessage);
      return;
    }
    const { data, error: requestError } = await supabase.rpc(
      "get_my_location_requests",
      { owner_secret: ownerSecret },
    );
    const requestData = (data ?? []) as LocationRequest[];
    if (requestError) setError(requestError.message);
    else setRequests(requestData);
    const ids = requestData.map((request) => request.id);
    if (ids.length) {
      const { data: shareData } = await supabase.rpc("get_my_location_shares", {
        owner_secret: ownerSecret,
      });
      const typedShares = (shareData ?? []) as LocationShare[];
      setShares(
        Object.fromEntries(
          typedShares.map((share) => [share.request_id, share]),
        ),
      );
    }
  }
  useEffect(() => {
    load();
    const timer = window.setInterval(load, 3000);
    return () => window.clearInterval(timer);
  }, [ownerSecret]);
  async function createRequest() {
    if (!isSupabaseConfigured) {
      setError(supabaseConfigurationMessage);
      return;
    }
    setBusy(true);
    setError("");
    const { data, error: createError } = await supabase.rpc(
      "create_location_request",
      { owner_secret: ownerSecret, request_token: createSecureToken() },
    );
    if (createError) setError(createError.message);
    else if (data?.[0]) setRequests((current) => [data[0], ...current]);
    setBusy(false);
  }
  async function cancelRequest(id: string) {
    const { error: cancelError } = await supabase.rpc(
      "cancel_location_request",
      { owner_secret: ownerSecret, request_id: id },
    );
    if (cancelError) setError(cancelError.message);
    else {
      setRequests((current) => current.filter((request) => request.id !== id));
      setShares((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    }
  }
  return (
    <main className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/dashboard">
          link<span className="brand-mark">cord</span>
        </Link>
        <div className="topbar-meta">
          <span>Browser-only sharing</span>
        </div>
      </header>
      <div className="page-wrap">
        <div className="dashboard-heading">
          <div>
            <div className="eyebrow">Private location sharing</div>
            <h1 className="display-title">
              A clearer way to ask, with consent built in.
            </h1>
            <p className="subhead">
              Create a link that expires in 30 minutes. Your friend decides
              whether to share their current browser location.
            </p>
          </div>
          <button
            className="primary-button"
            onClick={createRequest}
            disabled={busy || !isSupabaseConfigured}
          >
            {busy ? "Creating..." : "+ Generate location link"}
          </button>
        </div>
        {error && <p className="error-message">{error}</p>}
        <section>
          <div className="eyebrow">Your requests</div>
          {requests.length === 0 ? (
            <div className="empty-state panel">
              <span className="empty-icon">+</span>
              <p>
                {isSupabaseConfigured
                  ? "No active requests yet."
                  : "Connect Supabase to start creating links."}
              </p>
            </div>
          ) : (
            <div className="requests-grid">
              {requests.map((request) => (
                <LocationRequestCard
                  key={request.id}
                  request={request}
                  share={shares[request.id]}
                  onCancel={() => cancelRequest(request.id)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
