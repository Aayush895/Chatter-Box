import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { TbPhone } from 'react-icons/tb';
import { resetCallState } from '../../../Slices/callSlice';
import { getInitials } from '../../../../utitlity';
import { useNavigate, useLocation } from 'react-router';

function OutgoingCall() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const roomId = useSelector((state) => state.calls.roomId);
  const callerId = useSelector((state) => state.calls.callerId);
  const callerName = useSelector((state) => state.calls.callerName);
  const callerAvatarUrl = useSelector((state) => state.calls.callerAvatarUrl);
  const joineeId = useSelector((state) => state.calls.joineeId);
  const joineeName = useSelector((state) => state.calls.joineeName);
  const joineeAvatarUrl = useSelector((state) => state.calls.joineeAvatarUrl);
  const isCallInviteRejectedByCaller = useSelector(
    (state) => state.calls.isCallInviteRejectedByCaller
  );

  const joineeInitals = getInitials(joineeName);

  function handleEndCall() {
    dispatch({
      type: 'calls/callDeclinedByCaller',
      payload: {
        callerId,
        callerName,
        callerAvatarUrl,
        joineeId,
        joineeName,
        joineeAvatarUrl,
        roomId,
      },
    });
  }

  useEffect(() => {
    if (isCallInviteRejectedByCaller && location.pathname != '/welcome') {
      dispatch(resetCallState());
      navigate('/welcome', { replace: true });
    }
  }, [isCallInviteRejectedByCaller]);

  return (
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
          {joineeAvatarUrl ? (
            <img
              src={joineeAvatarUrl}
              alt={joineeName}
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            <div className="w-full h-full rounded-full bg-[#2C2640] flex items-center justify-center text-[40px] font-medium text-[#CBD5E1]">
              {joineeInitals}
            </div>
          )}
        </div>

        <h1 className="font-['Fraunces',serif] text-[26px] md:text-[30px] font-medium">
          {joineeName}
        </h1>
        <p className="font-['JetBrains_Mono',monospace] text-[13px] text-[#9992AC]">
          Calling…
        </p>
      </div>

      <div className="flex justify-center items-start px-3 py-4.5 md:p-5.5">
        <div className="flex flex-col items-center gap-2 text-xs text-[#9992AC]">
          <button
            type="button"
            aria-label="End call"
            className="w-17 h-13 md:w-19 md:h-14 rounded-[28px] bg-[#E5484D] border border-[#E5484D] text-white flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity"
            onClick={handleEndCall}
          >
            <TbPhone size={24} className="rotate-135" />
          </button>
          End call
        </div>
      </div>
    </div>
  );
}

export default OutgoingCall;
