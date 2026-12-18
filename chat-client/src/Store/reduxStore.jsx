import { configureStore } from '@reduxjs/toolkit';
import pendingRequestnotificationReducer from '../Slices/notificationSlice.jsx';
import messagesReducer from '../Slices/messagesSlice.jsx';
import callReducer from '../Slices/callSlice.jsx';
import { socketMiddleware } from '../Middlewares/socketMiddleware.js';
import { SOCKET_ENDPOINT } from '../Config/clientConfigs.js';

const reduxStore = configureStore({
  reducer: {
    pendingRequestsNotification: pendingRequestnotificationReducer,
    messages: messagesReducer,
    calls: callReducer,
  },
  middleware: (getDefaultMiddleware) => {
    return getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['calls/setUserStream'],
        ignoredPaths: ['calls.currentRoomInformation'],
      },
    }).concat(socketMiddleware(SOCKET_ENDPOINT));
  },
});

export default reduxStore;
