import { supabase } from './supabase'

export type LocationRequest = {
  id: string
  requester_id: string
  token: string
  status: 'pending' | 'shared' | 'expired' | 'cancelled'
  created_at: string
  expires_at: string
}

export type LocationShare = {
  id: string
  request_id: string
  latitude: number
  longitude: number
  accuracy: number
  shared_at: string
}

export type PublicLocationRequest = Pick<LocationRequest, 'id' | 'token' | 'status' | 'created_at' | 'expires_at'> & { requester_label: string }

export function createSecureToken() {
  const bytes = new Uint8Array(18)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => byte.toString(36).padStart(2, '0')).join('').slice(0, 24)
}

export function getOwnerSecret() {
  const key = 'linkcord-owner-secret'
  const existing = localStorage.getItem(key)
  if (existing) return existing
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  const secret = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  localStorage.setItem(key, secret)
  return secret
}

export function getAppUrl() {
  const configuredUrl = import.meta.env.VITE_PUBLIC_APP_URL?.trim().replace(/\/$/, '')
  return configuredUrl || window.location.origin
}

export function googleMapsUrl(latitude: number, longitude: number) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${latitude},${longitude}`)}`
}

export async function getPublicRequest(token: string) {
  const { data, error } = await supabase.rpc('get_location_request', { request_token: token })
  if (error) throw error
  return (data?.[0] ?? null) as PublicLocationRequest | null
}

export async function submitLocation(token: string, position: GeolocationPosition) {
  const { data, error } = await supabase.rpc('submit_location_share', {
    request_token: token,
    share_latitude: position.coords.latitude,
    share_longitude: position.coords.longitude,
    share_accuracy: position.coords.accuracy,
  })
  if (error) throw error
  return data
}

function currentPosition(): Promise<GeolocationPosition> {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    })
  })
}

export async function getBestCurrentPosition() {
  const first = await currentPosition()
  if (first.coords.accuracy <= 30) return first

  return new Promise<GeolocationPosition>((resolve, reject) => {
    let best = first
    let settled = false
    const watchId = navigator.geolocation.watchPosition(
      position => {
        if (position.coords.accuracy < best.coords.accuracy) best = position
        if (best.coords.accuracy <= 30 && !settled) {
          settled = true
          navigator.geolocation.clearWatch(watchId)
          resolve(best)
        }
      },
      error => {
        if (!settled) {
          settled = true
          navigator.geolocation.clearWatch(watchId)
          if (best) resolve(best)
          else reject(error)
        }
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    )
    window.setTimeout(() => {
      if (!settled) {
        settled = true
        navigator.geolocation.clearWatch(watchId)
        resolve(best)
      }
    }, 20000)
  })
}

export function geolocationErrorMessage(error: GeolocationPositionError) {
  if (error.code === error.PERMISSION_DENIED) return 'Location permission was denied. If you want to share your location, allow location access in your browser settings and try again.'
  if (error.code === error.TIMEOUT) return 'The location request timed out. Please try again.'
  return 'Unable to determine your location. Please make sure your device location services are enabled.'
}
