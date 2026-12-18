import { useRef, useEffect, useState } from 'react';
import { getErrorMessage } from '../../../../utitlity';

function OnGoingCall() {
  const [stream, setStream] = useState(null);
  const videoRef = useRef(null);

  useEffect(() => {
    async function fetchUserFeed() {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });

        setStream(mediaStream);
      } catch (error) {
        const { status, description } = getErrorMessage(error);
        console.error(status, description);
      }
    }

    fetchUserFeed();
  }, []);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="">
      <video
        ref={videoRef}
        style={{ width: '300px', height: '200px' }}
        muted={true}
        autoPlay
      />
    </div>
  );
}

export default OnGoingCall;
