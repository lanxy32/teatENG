'use client';

import { useEffect, useState } from 'react';

export default function DevInspector() {
  const [Inspector, setInspector] = useState<React.ComponentType<any> | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    // Only load in development and not already errored
    if (process.env.NODE_ENV === 'development' && !loadError) {
      import('react-dev-inspector')
        .then((mod) => {
          if (mod && mod.Inspector) {
            setInspector(() => mod.Inspector);
          } else {
            console.warn('react-dev-inspector module found but Inspector not available');
            setLoadError(true);
          }
        })
        .catch((err) => {
          // Only log if there's actual error information
          if (err && err.message) {
            console.warn('Failed to load react-dev-inspector:', err.message);
          }
          setLoadError(true);
        });
    }
  }, [loadError]);

  // Don't render anything if not loaded or errored
  if (!Inspector || loadError) {
    return null;
  }

  try {
    return <Inspector />;
  } catch (err) {
    // Silently handle render errors
    return null;
  }
}
