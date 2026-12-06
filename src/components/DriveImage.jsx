import React, { useEffect, useMemo, useState } from 'react';
import { getImageDisplayCandidates } from '../utils/driveMedia';

export default function DriveImage({
  src,
  alt = '',
  className = '',
  fallback = null,
}) {
  const candidates = useMemo(() => getImageDisplayCandidates(src), [src]);
  const [attemptIdx, setAttemptIdx] = useState(0);

  useEffect(() => {
    setAttemptIdx(0);
  }, [src]);

  if (candidates.length === 0 || attemptIdx >= candidates.length) {
    return fallback;
  }

  return (
    <img
      src={candidates[attemptIdx]}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setAttemptIdx((idx) => idx + 1)}
      className={className}
    />
  );
}
