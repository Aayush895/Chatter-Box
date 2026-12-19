import { useRef, useEffect } from 'react';

// Returns a ref for a <video> element and keeps its picture in sync with `stream`.
function useVideoStream(stream) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return videoRef;
}

export default useVideoStream;
