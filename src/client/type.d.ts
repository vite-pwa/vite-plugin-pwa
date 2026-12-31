import type { TrustedScriptURL } from 'trusted-types/lib'

export type { TrustedScriptURL }

/**
 * A function that returns the service worker trusted script url.
 *
 * @param swUrl The url for the service worker.
 * @returns The service worker script url.
 */
export type PWATrustedScriptURL = (swUrl: string) => TrustedScriptURL

export interface RegisterSWOptions {
  immediate?: boolean
  /**
   * Service worker trusted script url.
   *
   * @see https://developer.chrome.com/docs/workbox/modules/workbox-window#type-Workbox
   */
  trustedScriptUrl?: TrustedScriptURL | PWATrustedScriptURL
  /**
   * Called when the service worker has taken control and the page would normally reload.
   *
   * Useful to fully control the reload flow (for example, to defer reload until the next
   * SPA navigation).
   */
  onNeedReload?: () => void
  onNeedRefresh?: () => void
  onOfflineReady?: () => void
  /**
   * Called only if `onRegisteredSW` is not provided.
   *
   * @deprecated Use `onRegisteredSW` instead.
   * @param registration The service worker registration if available.
   */
  onRegistered?: (registration: ServiceWorkerRegistration | undefined) => void
  /**
   * Called once the service worker is registered (requires version `0.12.8+`).
   *
   * @param swScriptUrl The service worker script url.
   * @param registration The service worker registration if available.
   */
  onRegisteredSW?: (swScriptUrl: string, registration: ServiceWorkerRegistration | undefined) => void
  onRegisterError?: (error: any) => void
}
