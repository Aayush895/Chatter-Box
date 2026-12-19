import { createSlice } from '@reduxjs/toolkit';

const messagesSlice = createSlice({
  name: 'messages',
  initialState: {
    isMessageComponentVisible: false,
    senderId: null,
    receiverId: null,
    senderName: '',
    receiverName: '',
    receiverAvatarUrl: '',
    liveMessages: [],
    previousMessages: [],
    chatMessage: {
      senderId: null,
      receiverId: null,
      messageType: 'text',
      messageContent: '',
      attachmentURL: '',
      attachmentName: '',
    },
  },
  reducers: {
    showMessageComponent: function (state) {
      state.isMessageComponentVisible = true;
    },

    sendMessage: function (state, messageData) {
      //   TODO: If any issue with sending message then manually assign the data in the objects
      state.chatMessage = messageData.payload;
    },
    getSenderId: function (state, senderId) {
      state.senderId = senderId.payload;
    },
    getReceiverId: function (state, receiverId) {
      state.receiverId = receiverId.payload;
      state.liveMessages = [];
    },
    getReceiverAvatarUrl: function (state, avatarUrl) {
      state.receiverAvatarUrl = avatarUrl.payload;
    },
    getReceiverName: function (state, receiverNamePayload) {
      state.receiverName = receiverNamePayload.payload;
    },
    getSentMessage: function (state, sentMessagePayload) {
      state.liveMessages.push({
        from: 'me',
        message: sentMessagePayload.payload,
      });
    },
    getReceivedMessage: function (state, receivedMessagePayload) {
      state.liveMessages.push({
        from: 'them',
        message: receivedMessagePayload.payload,
      });
    },
    getPreviousMessages: function (state, previousMessagesPayload) {
      state.previousMessages = previousMessagesPayload.payload;
    },
  },
});

export const {
  showMessageComponent,
  sendMessage,
  getSenderId,
  getReceiverId,
  getSentMessage,
  getReceivedMessage,
  getPreviousMessages,
  getReceiverName,
  getReceiverAvatarUrl,
} = messagesSlice.actions;

export default messagesSlice.reducer;
