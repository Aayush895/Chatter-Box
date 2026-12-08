import { Server } from 'socket.io';
import { jwtAuthSocketMiddleware } from '../middlewares/jwtAuthSocketMiddleware.js';
import {
  updateFriendshipStatusController,
  storeChatInformationController,
} from '../controllers/friends.controller.js';
import { acknowledgementCallback, parseIncomingData } from '../utils/socketUtils.js';

function initializeSocketServer(httpServer) {
  // Initializing a web socket server
  const io = new Server(httpServer, {
    cors: 'http://localhost:5173',
  });

  io.use(jwtAuthSocketMiddleware);

  io.on('connection', socket => {
    // Create the room using the userId
    const { userInfo } = socket;
    const userId = userInfo.userId;

    // Create individual rooms for the individual users for receiving notifications when user is loggedin and socket is connected
    console.log('ROOM ID: ', userId);
    socket.join(`user:${userId}`);

    socket.on('friend-request:accept', async (data, acknowledge) => {
      try {
        const { senderId, receiverId, friendshipStatus } = parseIncomingData(data);
        const response = await updateFriendshipStatusController({
          senderId,
          receiverId,
          friendshipStatus,
        });

        io.to(`user:${senderId}`).to(`user:${receiverId}`).emit('request-status', response);
        acknowledge({ success: true, data: response });
      } catch (error) {
        acknowledge(acknowledgementCallback(error));
      }
    });

    socket.on('send-message', async (data, acknowledge) => {
      try {
        const { senderId, receiverId, messageContent, messageType, attachmentURL, attachmentName } =
          data;

        const response = await storeChatInformationController(
          senderId,
          receiverId,
          messageContent,
          messageType,
          attachmentURL,
          attachmentName
        );

        const dataObj = {
          senderInformation: {
            senderId: response.senderId,
            senderName: response.senderName,
          },
          receiverInformation: {
            receiverId: response.receiverId,
            receiverName: response.receiverName,
          },
          messageType,
          messageContent,
        };
        io.to(`user:${receiverId}`).emit('receive-message', dataObj);
        acknowledge({
          success: true,
          messageContent,
          message: 'message received by the sender',
        });
      } catch (error) {
        acknowledge(acknowledgementCallback(error));
      }
    });

    // TODO: Need to give the joinee a choice on whether to join the room or not. For now we have just created a room where both the users joins automatically the moment 'start-video-call' event is started.
    socket.on('start-video-call', async (data, acknowledge) => {
      const { senderId, receiverId } = data;
      const roomName = `CallRoomId: ${senderId}&${receiverId}`;
      // Create a room for the video call
      socket.join(roomName);
      // Emit the event once the user have joined the room
      // NOTE: Here, only the user which emitted the 'start-video-call' event has joined the room
      io.to(roomName).emit('ongoing-video-call', {
        callerId: senderId,
        joineeId: receiverId,
      });

      const participantsInTheRoom = await io.in(roomName).fetchSockets();
      console.log('LOGGING PARTICIPANTS: ', participantsInTheRoom.length);

      acknowledge({
        success: true,
        data: '',
        message: 'The joinee has accepted the request to join the call!',
      });
    });
  });

  return io;
}

export default initializeSocketServer;
