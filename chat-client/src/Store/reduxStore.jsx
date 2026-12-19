import { configureStore } from '@reduxjs/toolkit';
import pendingRequestnotificationReducer from '../Slices/notificationSlice.jsx';
import messagesReducer, { messagesInitialState } from '../Slices/messagesSlice.jsx';
import callReducer from '../Slices/callSlice.jsx';
import { socketMiddleware } from '../Middlewares/socketMiddleware.js';
import { SOCKET_ENDPOINT } from '../Config/clientConfigs.js';

const MESSAGES_STATE_KEY = 'messagesState';

function loadMessagesState() {
  try {
    const saved = JSON.parse(localStorage.getItem(MESSAGES_STATE_KEY));
    if (!saved) return messagesInitialState;

    return {
      ...messagesInitialState,
      isMessageComponentVisible: saved.isMessageComponentVisible ?? false,
      senderId: saved.senderId ?? null,
      receiverId: saved.receiverId ?? null,
      senderName: saved.senderName ?? '',
      receiverName: saved.receiverName ?? '',
      receiverAvatarUrl: saved.receiverAvatarUrl ?? '',
      liveMessages: [],
      previousMessages: [],
      chatMessage: { ...messagesInitialState.chatMessage },
    };
  } catch {
    return messagesInitialState;
  }
}

const reduxStore = configureStore({
  reducer: {
    pendingRequestsNotification: pendingRequestnotificationReducer,
    messages: messagesReducer,
    calls: callReducer,
  },
  preloadedState: {
    messages: loadMessagesState(),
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

reduxStore.subscribe(() => {
  const { messages } = reduxStore.getState();

  localStorage.setItem(
    MESSAGES_STATE_KEY,
    JSON.stringify({
      isMessageComponentVisible: messages.isMessageComponentVisible,
      senderId: messages.senderId,
      receiverId: messages.receiverId,
      senderName: messages.senderName,
      receiverName: messages.receiverName,
      receiverAvatarUrl: messages.receiverAvatarUrl,
    })
  );
});

export default reduxStore;
