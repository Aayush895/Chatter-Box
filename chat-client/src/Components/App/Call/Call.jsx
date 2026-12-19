import React, { useContext } from 'react';
import { useSelector } from 'react-redux';
import UserContext from '../../../Context/UserContext';
import OutgoingCall from './OutgoingCall';
import IncomingCall from './IncomingCall';

function Call() {
  const { userInfo } = useContext(UserContext);

  const isIncomingCall = useSelector((state) => state.calls.isIncomingCall);
  const callerId = useSelector((state) => state.calls.callerId);
  const isCallInviteAccepted = useSelector((state) => state.calls.isCallInviteAccepted);

  return (
    <>
      {userInfo.userId &&
      isIncomingCall &&
      callerId == userInfo.userId &&
      !isCallInviteAccepted ? (
        <OutgoingCall />
      ) : (
        <IncomingCall />
      )}
    </>
  );
}

export default Call;
