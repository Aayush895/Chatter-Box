import { createSlice } from '@reduxjs/toolkit';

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
    rooms: [], // rooms of accepted calls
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

      // acceptInvite can fire twice on the receiver (ack callback + 'starting-call' event),
      // so only add the room if it is not already stored
      if (payload.roomId && !state.rooms.includes(payload.roomId)) {
        state.rooms.push(payload.roomId);
      }
    },
    rejectInvite: function (state, { payload }) {
      state.isCallInviteRejected = true;
      state.isCallInviteAccepted = false;
      state.callerId = null;
      state.joineeId = null;
      state.callerName = null;
      state.joineeName = null;
      state.roomId = null;
      state.isIncomingCall = false;

      // Throw the declined room out of the array
      state.rooms = state.rooms.filter((id) => id !== payload?.roomId);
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
      state.callerId = null;
      state.callerName = null;
      state.joineeId = null;
      state.joineeName = null;
      state.roomId = null;
      state.isIncomingCall = false;
      state.isCallInviteAccepted = false;
      state.isCallInviteRejected = false;
    },
    // Dispatch this with a roomId when a call ends (hang up) to remove just that room
    removeRoom: function (state, { payload: roomId }) {
      state.rooms = state.rooms.filter((id) => id !== roomId);
      if (state.roomId === roomId) {
        state.roomId = null;
      }
    },
  },
});

export const {
  acceptInvite,
  rejectInvite,
  isIncomingCallStatus,
  removeRoom,
  resetCallState,
} = callSlice.actions;
export default callSlice.reducer;
