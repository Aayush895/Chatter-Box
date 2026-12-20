import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  isNotificationVisible: false,
  incomingRequest: [],
  lastAcceptedRequestData: null,
  lastDeclinedRequestData: null,
  isAcceptedRequestToastShown: false,
  isDeclinedRequestToastShown: false,
};

const pendingRequestsnotificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    showNotification: function (state) {
      if (state.isNotificationVisible == false) state.isNotificationVisible = true;
    },
    hideNotification: function (state) {
      if (state.isNotificationVisible == true) state.isNotificationVisible = false;
    },
    getIncomingRequestData: function (state, requestData) {
      state.incomingRequest.push(requestData.payload);
    },
    storeLastAcceptedRequestedData: function (state, acceptedRequestData) {
      state.lastAcceptedRequestData = acceptedRequestData.payload;
      state.isAcceptedRequestToastShown = false;
    },
    storeLastDeclinedRequestData: function (state, declinedRequestData) {
      state.lastDeclinedRequestData = declinedRequestData.payload;
      state.isDeclinedRequestToastShown = false;
    },
    markAcceptedRequestToastShown: function (state) {
      state.isAcceptedRequestToastShown = true;
    },
    markDeclinedRequestToastShown: function (state) {
      state.isDeclinedRequestToastShown = true;
    },
    clearIncomingRequestData: function (state) {
      state.incomingRequest = [];
    },
    resetNotifications: function () {
      return { ...initialState, incomingRequest: [] };
    },
  },
});

export const {
  showNotification,
  hideNotification,
  getIncomingRequestData,
  storeLastAcceptedRequestedData,
  storeLastDeclinedRequestData,
  markAcceptedRequestToastShown,
  markDeclinedRequestToastShown,
  clearIncomingRequestData,
  resetNotifications,
} = pendingRequestsnotificationSlice.actions;

export default pendingRequestsnotificationSlice.reducer;
