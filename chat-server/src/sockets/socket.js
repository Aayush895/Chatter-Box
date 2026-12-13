import { Server } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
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

    socket.on('video-call-invite', async (data, acknowledge) => {
      const { senderId, senderName, receiverId, receiverName } = data;
      io.to(`user:${receiverId}`).emit('incoming-video-call', {
        callerId: senderId,
        payload: {
          callerId: senderId,
          joineeId: receiverId,
          callerName: senderName,
          joineeName: receiverName,
        },
        message: 'Incoming call from ' + senderName,
      });

      acknowledge({
        success: true,
        data: '',
        message: 'Call initiated by ' + senderName + ' for ' + receiverId,
      });
    });

    socket.on('decline-call-invite', async (data, acknowledge) => {
      const { callerId, joineeId, joineeName } = data;
      io.to(`user:${callerId}`)
        .to(`user:${joineeId}`)
        .emit('declining-invite', {
          payload: {
            callerId,
            joineeId,
            isCallDeclined: true,
          },
          message: 'Call was declined by ' + joineeName,
        });

      acknowledge({
        success: true,
        data: '',
        message: 'Call initiated by sender was declined by ' + joineeName,
      });
    });

    socket.on('join-call-invite', async (data, acknowledge) => {
      const { callerId, joineeId, callerName, joineeName } = data;

      const roomId = `${uuidv4()}-${callerId}-${joineeId}`;

      socket.join(roomId);
      io.to(roomId).emit('starting-call', {
        payload: {
          callerId,
          joineeId,
          callerName,
          joineeName,
        },
        message: `${joineeName} has joined the call which was started by ${callerName}`,
      });

      acknowledge({
        success: true,
        data: '',
        message: `${joineeName} has joined the call which was initiated by ${callerName}`,
      });
    });
  });

  return io;
}

export default initializeSocketServer;
