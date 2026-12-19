import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  callerId: null,
  callerPeerId: null,
  callerName: null,
  callerAvatarUrl: null,
  joineeId: null,
  joineePeerId: null,
  joineeName: null,
  joineeAvatarUrl: null,
  roomId: null,
  isIncomingCall: false,
  isCallInviteAccepted: false,
  isCallInviteRejected: false,
  isCallInviteRejectedByCaller: false,
  currentRoomInformation: null, // { [userId]: { userId, name, peerId, stream } }
};

// ───────────────────────── Helpers ─────────────────────────

// Puts the state back to "no call in progress".
function resetToInitialState(state) {
  Object.assign(state, initialState);
}

function getJoineePeerId(info) {
  return info?.joineePeerId;
}

// The payload can arrive nested ({ callerInformation: {...} }) or flat ({ callerId, ... }).
// These two read either shape and return the nested one.
function getCallerInformation(payload) {
  return (
    payload?.callerInformation || {
      callerId: payload?.callerId,
      callerName: payload?.callerName,
      callerAvatarUrl: payload?.callerAvatarUrl,
      callerPeerId: payload?.callerPeerId,
    }
  );
}

function getJoineeInformation(payload) {
  return (
    payload?.joineeInformation || {
      joineeId: payload?.joineeId,
      joineeName: payload?.joineeName,
      joineeAvatarUrl: payload?.joineeAvatarUrl,
      joineePeerId: getJoineePeerId(payload),
    }
  );
}

// Builds the { [userId]: { userId, name, peerId, stream } } map for everyone in the call.
// Starts from the server's roomInformation, then fills in / overrides the caller and joinee.
function buildRoomParticipants(roomInformation, callerInformation, joineeInformation) {
  const participants = {};

  // 1. Copy what the server sent, making sure every entry has a `stream` slot.
  Object.entries(roomInformation || {}).forEach(([userId, info]) => {
    participants[String(userId)] = { ...info, stream: info?.stream ?? null };
  });

  // 2. Merge in the caller and joinee, keeping any existing values the new data lacks.
  const callAttendees = [
    {
      userId: callerInformation?.callerId ?? callerInformation?.userId,
      name: callerInformation?.callerName ?? callerInformation?.name,
      peerId: callerInformation?.callerPeerId ?? callerInformation?.peerId,
    },
    {
      userId: joineeInformation?.joineeId ?? joineeInformation?.userId,
      name: joineeInformation?.joineeName ?? joineeInformation?.name,
      peerId: getJoineePeerId(joineeInformation) ?? joineeInformation?.peerId,
    },
  ];

  callAttendees.forEach(({ userId, name, peerId }) => {
    if (userId == null) return;

    const key = String(userId);
    const existing = participants[key];

    participants[key] = {
      ...existing,
      userId,
      name: name ?? existing?.name ?? null,
      peerId: peerId ?? existing?.peerId ?? null,
      stream: existing?.stream ?? null,
    };
  });

  return participants;
}

// ───────────────────────── Slice ─────────────────────────

const callSlice = createSlice({
  name: 'calls',
  initialState,
  reducers: {
    // Someone is calling us: store who and which room, but we haven't answered yet.
    isIncomingCallStatus: function (state, { payload }) {
      state.isIncomingCall = true;
      state.isCallInviteAccepted = false;
      state.isCallInviteRejected = false;
      state.isCallInviteRejectedByCaller = false;
      state.callerId = payload.callerId;
      state.callerPeerId = payload.callerPeerId ?? null;
      state.callerName = payload.callerName;
      state.callerAvatarUrl = payload.callerAvatarUrl ?? null;
      state.joineeId = payload.joineeId;
      state.joineeName = payload.joineeName;
      state.joineeAvatarUrl = payload.joineeAvatarUrl ?? null;
      state.roomId = payload.roomId;
    },

    // The call was accepted: store both sides' details and build the participants map.
    acceptInvite: function (state, { payload }) {
      const callerInformation = getCallerInformation(payload);
      const joineeInformation = getJoineeInformation(payload);

      state.isCallInviteAccepted = true;
      state.isCallInviteRejected = false;
      state.callerId = callerInformation.callerId;
      state.callerPeerId = callerInformation.callerPeerId ?? null;
      state.callerName = callerInformation.callerName;
      state.callerAvatarUrl = callerInformation.callerAvatarUrl ?? state.callerAvatarUrl;
      state.joineeId = joineeInformation.joineeId;
      state.joineePeerId = getJoineePeerId(joineeInformation) ?? null;
      state.joineeName = joineeInformation.joineeName;
      state.joineeAvatarUrl = joineeInformation.joineeAvatarUrl ?? state.joineeAvatarUrl;
      state.roomId = payload?.roomId ?? null;
      state.currentRoomInformation = buildRoomParticipants(
        payload?.roomInformation,
        callerInformation,
        joineeInformation
      );
    },

    // The call was declined: wipe the call and flag the rejection.
    rejectInvite: function (state) {
      resetToInitialState(state);
      state.isCallInviteRejected = true;
    },

    // The caller ended the call: flag it so both sides can leave the call screen.
    callEndedByCaller: function (state) {
      state.isCallInviteRejectedByCaller = true;
    },

    // Attach a media stream to one participant (ignored if they aren't in the room).
    setUserStream: function (state, { payload }) {
      const participant = state.currentRoomInformation?.[String(payload.userId)];
      if (!participant) return;
      participant.stream = payload.stream;
    },

    leaveCall: function (state) {
      resetToInitialState(state);
    },

    resetCallState: function (state) {
      resetToInitialState(state);
    },
  },
});

export const {
  isIncomingCallStatus,
  acceptInvite,
  rejectInvite,
  callEndedByCaller,
  setUserStream,
  leaveCall,
  resetCallState,
} = callSlice.actions;
export default callSlice.reducer;
