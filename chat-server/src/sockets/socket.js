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

  // Track the PeerJS ids exchanged for each call room so the handlers can log
  // when both the caller and joinee are present and ready to start the call.
  const roomPeerIds = new Map();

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
      const { senderId, senderName, receiverId, receiverName, callerPeerId } = data;

      // The room is created once, here. Everyone else learns its name from this payload.
      const roomId = `${uuidv4()}-${senderId}-${receiverId}`;
      roomPeerIds.set(roomId, { callerPeerId, joineerPeerId: null });

      const payload = {
        callerId: senderId,
        joineeId: receiverId,
        callerName: senderName,
        joineeName: receiverName,
        roomId,
      };

      socket.join(roomId);

      console.log(
        `[CALL] Caller joined room ${roomId} | callerId=${senderId} (${senderName}) | callerPeerId=${callerPeerId} | waiting for joineeId=${receiverId} (${receiverName})`
      );

      io.to(`user:${senderId}`).emit('join-call-room', {
        callerId: senderId,
        payload,
        message: 'Caller has joined the room for video interaction',
      });

      io.to(`user:${receiverId}`).emit('incoming-video-call', {
        callerId: senderId,
        payload,
        message: 'Incoming call from ' + senderName,
      });

      acknowledge({
        success: true,
        data: { payload },
        message: 'Call initiated by ' + senderName + ' for ' + receiverId,
      });
    });

    socket.on('decline-call-invite', async (data, acknowledge) => {
      const { callerId, joineeId, joineeName, roomId } = data;

      io.to(`user:${callerId}`)
        .to(`user:${joineeId}`)
        .emit('declining-invite', {
          payload: {
            callerId,
            joineeId,
            roomId,
            isCallDeclined: true,
          },
          message: 'Call was declined by ' + joineeName,
        });

      // A Socket.IO room is only removed when its last socket leaves it,
      // so make the caller's socket(s) leave to actually clean it up.
      if (roomId) {
        io.in(`user:${callerId}`).socketsLeave(roomId);
        roomPeerIds.delete(roomId);
      }

      acknowledge({
        success: true,
        data: '',
        message: 'Call initiated by sender was declined by ' + joineeName,
      });
    });

    socket.on('join-call-invite', async (data, acknowledge) => {
      const { callerId, joineeId, callerName, joineeName, roomId, joineerPeerId } = data;

      // Without this guard, socket.join(undefined) would put users in a room literally named "undefined"
      if (!roomId) {
        acknowledge({ success: false, message: 'roomId is required to join a call' });
        return;
      }

      const payload = { callerId, joineeId, callerName, joineeName, roomId };

      socket.join(roomId);

      const peerInfo = roomPeerIds.get(roomId) || {};
      const callerPeerId = data.callerPeerId || peerInfo.callerPeerId;
      roomPeerIds.set(roomId, { callerPeerId, joineerPeerId });

      const joinedSocketCount = io.sockets.adapter.rooms.get(roomId)?.size ?? 0;
      const bothUsersJoined = joinedSocketCount >= 2;

      console.log(
        `[CALL] Joinee joined room ${roomId} | joineeId=${joineeId} (${joineeName}) | joineerPeerId=${joineerPeerId} | callerId=${callerId} (${callerName}) | callerPeerId=${callerPeerId} | socketsInRoom=${joinedSocketCount}`
      );
      console.log(
        `[CALL] ${bothUsersJoined ? 'Both users have joined the room — ready to initiate the call' : 'Waiting for the other user to join the room'} | roomId=${roomId} | caller=${callerName} [${callerId}/${callerPeerId}] | joinee=${joineeName} [${joineeId}/${joineerPeerId}]`
      );

      io.to(`user:${joineeId}`).emit('join-call-room', {
        callerId,
        payload,
        message: 'Joinee has accepted the call & joined the room for video interaction',
      });

      // Now both users are in the same room, so this reaches the caller as well
      io.to(roomId).emit('starting-call', {
        payload,
        message: `${joineeName} has joined the call which was started by ${callerName}`,
      });

      acknowledge({
        success: true,
        data: { payload },
        message: `${joineeName} has joined the call which was initiated by ${callerName}`,
      });
    });

    socket.on('leave-call', async (data, acknowledge) => {
      const { callerId, joineeId, roomId } = data || {};

      if (!roomId) {
        acknowledge({ success: false, message: 'roomId is required to leave a call' });
        return;
      }

      // Only allow leaving a room this socket is actually a member of
      if (!socket.rooms.has(roomId)) {
        acknowledge({ success: false, message: 'You are not in this call room' });
        return;
      }

      // Remove all of this user's sockets (tabs) from the call room and clean the map
      io.in(`user:${userId}`).socketsLeave(roomId);
      roomPeerIds.delete(roomId);

      // Notify the other participant that the call has ended
      io.to(roomId).emit('call-ended', {
        payload: { callerId, joineeId, roomId },
        message: 'The other participant left the call',
      });

      console.log(
        `[CALL] User left room ${roomId} | userId=${userId} | callerId=${callerId} | joineeId=${joineeId}`
      );

      acknowledge({
        success: true,
        data: { roomId },
        message: 'Left the call room',
      });
    });
  });

  return io;
}

export default initializeSocketServer;
