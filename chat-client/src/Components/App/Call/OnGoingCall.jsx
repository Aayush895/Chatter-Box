import { useRef, useEffect, useContext } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import UserContext from '../../../Context/UserContext';
import { getErrorMessage, getPeerId as getPeer } from '../../../../utitlity';
import { setUserStream } from '../../../Slices/callSlice';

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

function OnGoingCall({ onLeave }) {
  const dispatch = useDispatch();
  const { userInfo } = useContext(UserContext);

  const callerId = useSelector((state) => state.calls.callerId);
  const callerPeerId = useSelector((state) => state.calls.callerPeerId);
  const joineeId = useSelector((state) => state.calls.joineeId);
  const joineePeerId = useSelector((state) => state.calls.joineePeerId);
  const currentRoomInformation = useSelector(
    (state) => state.calls.currentRoomInformation
  );

  const localUserId = userInfo?.userId;
  const isCaller = localUserId != null && String(localUserId) === String(callerId);
  const remoteUserId = isCaller ? joineeId : callerId;
  const remotePeerId = isCaller ? joineePeerId : callerPeerId;

  const localStream = currentRoomInformation?.[String(localUserId)]?.stream ?? null;
  const remoteStream = currentRoomInformation?.[String(remoteUserId)]?.stream ?? null;

  const localVideoRef = useVideoStream(localStream);
  const remoteVideoRef = useVideoStream(remoteStream);

  useEffect(() => {
    if (localUserId == null || remoteUserId == null || !remotePeerId) return undefined;

    let cancelled = false;
    let peer = null;
    let localMediaStream = null;
    let activeCall = null;

    // Listeners we add to the peer, kept so the cleanup below can remove them.
    let onPeerOpen = null;
    let onIncomingCall = null;

    function logError(error) {
      if (cancelled) return;
      const { status, description } = getErrorMessage(error);
      console.error(status, description);
    }

    function handleRemoteStream(stream) {
      if (cancelled) return;
      dispatch(setUserStream({ userId: remoteUserId, stream }));
    }

    // Wires up a PeerJS call (outgoing or incoming) so its stream lands in the store.
    function attachCall(call) {
      activeCall = call;
      call.on('stream', handleRemoteStream);
      call.on('error', logError);
      call.on('close', () => {
        if (!cancelled) {
          dispatch(setUserStream({ userId: remoteUserId, stream: null }));
        }
      });
    }

    // Asks for camera + mic, and stores our own stream so the local preview shows it.
    async function startLocalMedia() {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });

      // The component was closed while the permission prompt was open.
      if (cancelled) {
        mediaStream.getTracks().forEach((track) => track.stop());
        return null;
      }

      localMediaStream = mediaStream;
      dispatch(setUserStream({ userId: localUserId, stream: mediaStream }));
      return mediaStream;
    }

    // Caller: get our camera, then ring the other peer once we're connected to PeerJS.
    async function startAsCaller() {
      const mediaStream = await startLocalMedia();
      if (!mediaStream) return;

      const callRemotePeer = () => attachCall(peer.call(remotePeerId, mediaStream));

      if (peer.open) {
        callRemotePeer();
      } else {
        onPeerOpen = callRemotePeer;
        peer.once('open', onPeerOpen);
      }
    }

    // Callee: start listening for the call straight away so we can't miss it,
    // and answer as soon as our camera is ready.
    async function startAsCallee() {
      onIncomingCall = (call) => {
        if (cancelled || activeCall) {
          call.close();
          return;
        }

        attachCall(call);

        // If the camera isn't ready yet, we answer after it is (see below).
        if (localMediaStream) call.answer(localMediaStream);
      };
      peer.on('call', onIncomingCall);

      const mediaStream = await startLocalMedia();
      if (!mediaStream) return;

      // The call may have rung while we were waiting for camera permission.
      if (activeCall) activeCall.answer(mediaStream);
    }

    async function startCall() {
      try {
        peer = getPeer();
        peer.on('error', logError);

        if (isCaller) {
          await startAsCaller();
        } else {
          await startAsCallee();
        }
      } catch (error) {
        logError(error);
      }
    }

    startCall();

    return () => {
      cancelled = true;

      if (peer) {
        peer.off('error', logError);
        if (onPeerOpen) peer.off('open', onPeerOpen);
        if (onIncomingCall) peer.off('call', onIncomingCall);
      }

      if (activeCall) {
        activeCall.off('stream', handleRemoteStream);
        activeCall.close();
      }

      if (localMediaStream) {
        localMediaStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isCaller, localUserId, remoteUserId, remotePeerId, dispatch]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#14111F] p-6 text-[#F3F1F7]">
      <div className="relative w-full max-w-3xl aspect-video overflow-hidden rounded-2xl border border-[#2C2640] bg-black">
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="h-full w-full object-cover"
        />
        <video
          ref={localVideoRef}
          autoPlay
          muted
          playsInline
          className="absolute bottom-3 right-3 w-32 rounded-xl border border-[#2C2640] object-cover sm:w-44"
        />
      </div>

      <button
        type="button"
        onClick={onLeave}
        className="rounded-[28px] border border-[#E5484D] bg-[#E5484D] px-8 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
      >
        End call
      </button>
    </div>
  );
}

export default OnGoingCall;
