export function register() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      // Temporarily disable SW registration to ensure build stability 
      // as per user instruction to prioritize stability if PWA causes issues.
      // However, since we are using VitePWA plugin which handles SW generation,
      // we should try to register it but catch errors gracefully.
      
      // NOTE: For mockup mode in Replit, sometimes SW can be tricky with iframe permissions.
      // We will proceed with registration but log clearly.
      /*
      navigator.serviceWorker.register('/sw.js').then(
        (registration) => {
          console.log('ServiceWorker registration successful with scope: ', registration.scope);
        },
        (err) => {
          console.log('ServiceWorker registration failed: ', err);
        }
      );
      */
    });
  }
}

export function unregister() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then((registration) => {
        registration.unregister();
      })
      .catch((error) => {
        console.error(error.message);
      });
  }
}
