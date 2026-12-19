import { useContext, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useLocation } from 'react-router';
import UserContext from '../../../Context/UserContext';
import { getInitials, getPeerObject } from '../../../../utitlity';
import { IoVideocamOutline } from 'react-icons/io5';
import { MdMoreVert } from 'react-icons/md';

function ChatNav() {
  const navigate = useNavigate();
  const location = useLocation();

  const receiverName = useSelector((state) => state.messages.receiverName);
  const receiverAvatarUrl = useSelector((state) => state.messages.receiverAvatarUrl);
  const senderId = useSelector((state) => state.messages.senderId);
  const receiverId = useSelector((state) => state.messages.receiverId);

  const callerId = useSelector((state) => state.calls.callerId);
  const isCallInviteAccepted = useSelector((state) => state.calls.isCallInviteAccepted);

  const { userInfo } = useContext(UserContext);
  const dispatch = useDispatch();
  const initials = getInitials(receiverName);

  function handleInitiateVideoCall() {
    const currCallerPeer = getPeerObject();

    // If the connection is already established with the peerjs server then initiate the call otherwise do it once the connection has been established
    if (currCallerPeer.open) {
      sendInvite(currCallerPeer.id);
    } else {
      currCallerPeer.on('open', sendInvite);
    }
  }

  function sendInvite(currCallerPeerId) {
    dispatch({
      type: 'calls/callInvite',
      payload: {
        senderId,
        senderName: userInfo.userName,
        senderAvatarUrl: userInfo.avatarUrl,
        receiverId,
        receiverName,
        receiverAvatarUrl,
        callerPeerId: currCallerPeerId,
      },
    });
  }

  useEffect(() => {
    if (
      userInfo?.userId &&
      callerId == userInfo?.userId &&
      isCallInviteAccepted &&
      location.pathname != '/call'
    ) {
      navigate('/call');
      return;
    }
  }, [isCallInviteAccepted, callerId]);

  return (
    <div className="flex items-center justify-between shrink-0 gap-2 bg-[#1A1628] border-b border-[#2C2640]">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors duration-200 hover:bg-[#241E38]">
          <div className="relative shrink-0">
            {receiverAvatarUrl ? (
              <img
                src={receiverAvatarUrl}
                alt={receiverName}
                className="w-11 h-11 rounded-full object-cover"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-[#2C2640] flex items-center justify-center text-sm font-semibold text-slate-300">
                {initials}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[13.5px] font-medium text-[#F3F1F7] truncate">
              {receiverName}
            </p>
            <p className={`text-xs font-['JetBrains_Mono',monospace]`}></p>
          </div>
        </div>
      </div>
      <div className="flex items-center shrink-0 gap-3 px-3 sm:gap-5 sm:px-6">
        <IoVideocamOutline
          size={45}
          className="text-slate-600 cursor-pointer hover:bg-[#241E38] rounded-full p-2.5"
          onClick={handleInitiateVideoCall}
        />
        <MdMoreVert
          size={45}
          className="text-slate-600 cursor-pointer hover:bg-[#241E38] rounded-full p-2.5"
        />
      </div>
    </div>
  );
}

export default ChatNav;
