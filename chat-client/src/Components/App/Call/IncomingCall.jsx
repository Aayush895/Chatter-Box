import { useEffect, useContext } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, useLocation } from 'react-router';
import { resetCallState } from '../../../Slices/callSlice';
import { TbPhone, TbVideo } from 'react-icons/tb';
import { getInitials, getPeerObject } from '../../../../utitlity';
import UserContext from '../../../Context/UserContext';
import OnGoingCall from './OnGoingCall';

function IncomingCall() {
  const { userInfo } = useContext(UserContext);

  const dispatch = useDispatch();

  const navigate = useNavigate();
  const location = useLocation();

  const callerName = useSelector((state) => state.calls.callerName);
  const callerAvatarUrl = useSelector((state) => state.calls.callerAvatarUrl);
  const callerId = useSelector((state) => state.calls.callerId);
  const callerPeerId = useSelector((state) => state.calls.callerPeerId);
  const joineeId = useSelector((state) => state.calls.joineeId);
  const joineeName = useSelector((state) => state.calls.joineeName);
  const joineeAvatarUrl = useSelector((state) => state.calls.joineeAvatarUrl);
  const roomId = useSelector((state) => state.calls.roomId);
  const isCallInviteRejected = useSelector((state) => state.calls.isCallInviteRejected);
  const isCallInviteRejectedByCaller = useSelector(
    (state) => state.calls.isCallInviteRejectedByCaller
  );
  const isCallInviteAccepted = useSelector((state) => state.calls.isCallInviteAccepted);

  const displayName = callerName;
  const initials = getInitials(displayName);

  function handleDeclineCall() {
    dispatch({
      type: 'calls/declineCall',
      payload: {
        callerId,
        joineeId,
        joineeName,
        roomId,
      },
    });
  }

  function handleAcceptCall() {
    const joineePeer = getPeerObject();
    if (joineePeer.open) {
      joinCall(joineePeer.id);
      return;
    }
    let hasJoined = false;

    function handlePeerOpen(peerId) {
      if (hasJoined) return;
      hasJoined = true;
      joinCall(peerId);
    }
    joineePeer.on('open', handlePeerOpen);
  }

  function joinCall(peerId) {
    dispatch({
      type: 'calls/joinCall',
      payload: {
        callerId,
        joineeId,
        callerName,
        joineeName,
        callerAvatarUrl,
        joineeAvatarUrl,
        callerPeerId,
        roomId,
        joineePeerId: peerId,
      },
    });
  }

  function handleLeaveCall() {
    dispatch({
      type: 'calls/leaveCall',
      payload: { callerId, joineeId, roomId },
    });
    navigate('/welcome', { replace: true });
  }

  useEffect(() => {
    if (
      (isCallInviteRejected || isCallInviteRejectedByCaller) &&
      location.pathname != '/welcome'
    ) {
      dispatch(resetCallState());
      navigate('/welcome', { replace: true });
      return;
    }
  }, [isCallInviteRejected, isCallInviteRejectedByCaller]);

  useEffect(() => {
    if (!roomId && location.pathname === '/call') {
      navigate('/welcome', { replace: true });
    }
  }, [roomId, location.pathname, navigate]);

  return (
    <>
      {isCallInviteAccepted == false ? (
        <div className="fixed inset-0 z-100 flex flex-col overflow-hidden bg-[radial-gradient(120%_120%_at_0%_0%,#201A38_0%,#14111F_60%)] text-[#F3F1F7]">
          <style>{`
        @keyframes wisp-ping {
          0% { transform: scale(0.9); opacity: 1; }
          100% { transform: scale(1.12); opacity: 0; }
        }
      `}</style>

          <div className="flex items-center justify-between gap-3 px-4 py-3.5 md:px-5.5 md:py-4.5">
            <div className="flex items-center gap-2 font-['Fraunces',serif] italic font-semibold text-lg">
              <span className="text-[#FF6B4D] rotate-180 inline-block not-italic">◡</span>
              Wisp
            </div>
            <span className="font-['JetBrains_Mono',monospace] text-[13px] text-[#6B6480]">
              Video call
            </span>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center p-6">
            <div className="relative w-33 h-33 mb-6.5">
              <span className="pointer-events-none absolute -inset-5.5 rounded-full border border-[#FF6B4D]/35 animate-[wisp-ping_2.2s_ease-out_infinite] motion-reduce:animate-none" />
              <span className="pointer-events-none absolute -inset-11.5 rounded-full border border-[#FF6B4D]/20 animate-[wisp-ping_2.2s_ease-out_infinite] [animation-delay:0.7s] motion-reduce:animate-none" />
              {callerAvatarUrl ? (
                <img
                  src={callerAvatarUrl}
                  alt={displayName}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <div className="w-full h-full rounded-full bg-[#2C2640] flex items-center justify-center text-[40px] font-medium text-[#CBD5E1]">
                  {initials}
                </div>
              )}
            </div>

            <h1 className="font-['Fraunces',serif] text-[26px] md:text-[30px] font-medium">
              {displayName}
            </h1>
            <p className="font-['JetBrains_Mono',monospace] text-[13px] text-[#9992AC]">
              Incoming video call
            </p>
          </div>

          <div className="flex justify-center items-start gap-14 px-3 py-4.5 md:p-5.5">
            <div className="flex flex-col items-center gap-2 text-xs text-[#9992AC]">
              <button
                type="button"
                aria-label="Decline"
                onClick={handleDeclineCall}
                className="w-17 h-13 md:w-19 md:h-14 rounded-[28px] bg-[#E5484D] border border-[#E5484D] text-white flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity"
              >
                <TbPhone size={24} className="rotate-135" />
              </button>
              Decline
            </div>

            <div className="flex flex-col items-center gap-2 text-xs text-[#9992AC]">
              <button
                type="button"
                aria-label="Join call"
                onClick={handleAcceptCall}
                className="w-17 h-13 md:w-19 md:h-14 rounded-[28px] bg-[#5EEAD4] border border-[#5EEAD4] text-[#04342C] flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity"
              >
                <TbVideo size={24} />
              </button>
              Join
            </div>
          </div>
        </div>
      ) : (
        (callerId == userInfo?.userId || joineeId == userInfo?.userId) && (
          <OnGoingCall onLeave={handleLeaveCall} />
        )
      )}
    </>
  );
}

export default IncomingCall;
