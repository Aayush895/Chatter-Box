import { createSlice } from '@reduxjs/toolkit';

const callSlice = createSlice({
  name: 'calls',
  initialState: {
    callerId: null,
    callerName: null,
    joineeId: null,
    joineeName: null,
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
    },
    rejectInvite: function (state) {
      state.isCallInviteRejected = true;
      state.isCallInviteAccepted = false;
      state.callerId = null;
      state.joineeId = null;
      state.callerName = null;
      state.joineeName = null;
      state.isIncomingCall = false;
    },
    isIncomingCallStatus: function (state, { payload }) {
      state.isIncomingCall = true;
      state.callerId = payload.callerId;
      state.callerName = payload.callerName;
      state.joineeId = payload.joineeId;
      state.joineeName = payload.joineeName;
    },
  },
});

export const { acceptInvite, rejectInvite, isIncomingCallStatus } = callSlice.actions;
export default callSlice.reducer;
