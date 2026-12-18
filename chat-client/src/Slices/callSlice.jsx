import { createSlice } from '@reduxjs/toolkit';

function clearCallState(state) {
  state.callerId = null;
  state.callerName = null;
  state.joineeId = null;
  state.joineeName = null;
  state.roomId = null;
  state.isIncomingCall = false;
  state.isCallInviteAccepted = false;
  state.isCallInviteRejected = false;
}

const callSlice = createSlice({
  name: 'calls',
  initialState: {
    callerId: null,
    callerName: null,
    joineeId: null,
    joineeName: null,
    roomId: null, // room of the call currently ringing / in progress
    isIncomingCall: false,
    isCallInviteAccepted: false,
    isCallInviteRejected: false,
  },
  reducers: {
    acceptInvite: function (state, { payload }) {
      state.isCallInviteAccepted = true;
      state.isCallInviteRejected = false;
      state.callerId = payload.callerId;
      state.joineeId = payload.joineeId;
      state.callerName = payload.callerName;
      state.joineeName = payload.joineeName;
      state.roomId = payload.roomId;
    },
    rejectInvite: function (state) {
      clearCallState(state);
      state.isCallInviteRejected = true;
    },
    isIncomingCallStatus: function (state, { payload }) {
      state.isIncomingCall = true;
      state.callerId = payload.callerId;
      state.callerName = payload.callerName;
      state.joineeId = payload.joineeId;
      state.joineeName = payload.joineeName;
      state.roomId = payload.roomId;
    },
    resetCallState: function (state) {
      clearCallState(state);
    },
    leaveCall: function (state) {
      clearCallState(state);
    },
  },
});

export const {
  acceptInvite,
  rejectInvite,
  isIncomingCallStatus,
  leaveCall,
  resetCallState,
} = callSlice.actions;
export default callSlice.reducer;
