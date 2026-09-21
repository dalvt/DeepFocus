export function registerServiceWorker() {
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          if (import.meta.env.DEV) {
            console.log('DeepFocus PWA ServiceWorker active:', registration.scope)
          }
        })
        .catch((err) => {
          console.warn('DeepFocus ServiceWorker registration failed:', err)
        })
    })
  }
}
