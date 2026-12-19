import { Server } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import { jwtAuthSocketMiddleware } from '../middlewares/jwtAuthSocketMiddleware.js';
import {
  updateFriendshipStatusController,
  storeChatInformationController,
} from '../controllers/friends.controller.js';
import { acknowledgementCallback, parseIncomingData } from '../utils/socketUtils.js';

// Every user has a personal room so we can notify them on any of their open tabs.
const userRoom = userId => `user:${userId}`;

function initializeSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: 'http://localhost:5173',
  });

  // PeerJS ids exchanged for each call room: roomId -> { callerPeerId, joineePeerId }
  const roomPeerIds = new Map();

  io.use(jwtAuthSocketMiddleware);

  io.on('connection', socket => {
    const { userId } = socket.userInfo;

    console.log('ROOM ID: ', userId);
    socket.join(userRoom(userId));

    // ───────────────────────── Friends & chat ─────────────────────────

    const handleFriendRequestAccept = async (data, acknowledge) => {
      try {
        const { senderId, receiverId, friendshipStatus } = parseIncomingData(data);
        const response = await updateFriendshipStatusController({
          senderId,
          receiverId,
          friendshipStatus,
        });

        io.to(userRoom(senderId)).to(userRoom(receiverId)).emit('request-status', response);
        acknowledge({ success: true, data: response });
      } catch (error) {
        acknowledge(acknowledgementCallback(error));
      }
    };

    const handleSendMessage = async (data, acknowledge) => {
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

        io.to(userRoom(receiverId)).emit('receive-message', {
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
        });

        acknowledge({
          success: true,
          messageContent,
          message: 'message received by the sender',
        });
      } catch (error) {
        acknowledge(acknowledgementCallback(error));
      }
    };

    // ───────────────────────── Video calls ─────────────────────────

    // Caller starts a call: create the room, join it, and ring the receiver.
    const handleVideoCallInvite = async (data, acknowledge) => {
      const { senderId, senderName, senderAvatarUrl, receiverId, receiverName, receiverAvatarUrl, callerPeerId } = data;

      // The room is created once, here. Everyone else learns its name from this payload.
      const roomId = `${uuidv4()}-${senderId}-${receiverId}`;
      roomPeerIds.set(roomId, { callerPeerId, joineePeerId: null });
      socket.join(roomId);

      console.log(
        `[CALL] Caller joined room ${roomId} | callerId=${senderId} (${senderName}) | callerPeerId=${callerPeerId} | waiting for joineeId=${receiverId} (${receiverName})`
      );

      const payload = {
        callerId: senderId,
        joineeId: receiverId,
        callerName: senderName,
        joineeName: receiverName,
        callerAvatarUrl: senderAvatarUrl,
        joineeAvatarUrl: receiverAvatarUrl,
        callerPeerId,
        roomId,
      };

      io.to(userRoom(receiverId)).emit('incoming-video-call', {
        callerId: senderId,
        payload,
        message: 'Incoming call from ' + senderName,
      });

      acknowledge({
        success: true,
        data: { payload },
        message: 'Call initiated by ' + senderName + ' for ' + receiverId,
      });
    };

    // Receiver rejects the call: tell both sides and tear down the room.
    const handleDeclineCallInvite = async (data, acknowledge) => {
      const { callerId, joineeId, joineeName, roomId } = data;

      io.to(userRoom(callerId))
        .to(userRoom(joineeId))
        .emit('declining-invite', {
          payload: { callerId, joineeId, roomId, isCallDeclined: true },
          message: 'Call was declined by ' + joineeName,
        });

      // A Socket.IO room is only removed when its last socket leaves it,
      // so make the caller's socket(s) leave to actually clean it up.
      if (roomId) {
        io.in(userRoom(callerId)).socketsLeave(roomId);
        roomPeerIds.delete(roomId);
      }

      acknowledge({
        success: true,
        data: '',
        message: 'Call initiated by sender was declined by ' + joineeName,
      });
    };

    // Receiver accepts: join the room, then send both users the call details.
    const handleJoinCallInvite = async (data, acknowledge) => {
      const { callerId, joineeId, callerName, joineeName, callerAvatarUrl, joineeAvatarUrl, roomId, joineePeerId } = data;

      if (!roomId) {
        acknowledge({ success: false, message: 'roomId is required to join a call' });
        return;
      }

      socket.join(roomId);

      const peerInfo = roomPeerIds.get(roomId) || {};
      const callerPeerId = data.callerPeerId || peerInfo.callerPeerId;
      roomPeerIds.set(roomId, { callerPeerId, joineePeerId });

      const socketsInRoom = io.sockets.adapter.rooms.get(roomId)?.size ?? 0;
      const bothUsersJoined = socketsInRoom >= 2;

      console.log(
        `[CALL] Joinee joined room ${roomId} | joineeId=${joineeId} (${joineeName}) | joineePeerId=${joineePeerId} | callerId=${callerId} (${callerName}) | callerPeerId=${callerPeerId} | socketsInRoom=${socketsInRoom}`
      );
      console.log(
        `[CALL] ${
          bothUsersJoined
            ? 'Both users have joined the room — ready to initiate the call'
            : 'Waiting for the other user to join the room'
        } | roomId=${roomId}`
      );

      const clientPayload = {
        callerInformation: { callerId, callerPeerId, callerName, callerAvatarUrl },
        joineeInformation: { joineeId, joineePeerId, joineeName, joineeAvatarUrl },
        roomId,
        roomInformation: {
          [callerId]: { userId: callerId, name: callerName, peerId: callerPeerId },
          [joineeId]: { userId: joineeId, name: joineeName, peerId: joineePeerId },
        },
      };

      const message = `${joineeName} has joined the call which was started by ${callerName}`;

      // Both users are now in the room, so both receive the call details.
      io.to(roomId).emit('starting-call', { payload: clientPayload, message });

      acknowledge({
        success: true,
        data: { payload: clientPayload },
        message: `${joineeName} has joined the call which was initiated by ${callerName}`,
      });
    };

    // Either participant hangs up: remove them from the room and notify the other.
    const handleLeaveCall = async (data, acknowledge) => {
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
      io.in(userRoom(userId)).socketsLeave(roomId);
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
    };

    // ───────────────────────── Event registration ─────────────────────────

    socket.on('friend-request:accept', handleFriendRequestAccept);
    socket.on('send-message', handleSendMessage);

    socket.on('video-call-invite', handleVideoCallInvite);
    socket.on('decline-call-invite', handleDeclineCallInvite);
    socket.on('join-call-invite', handleJoinCallInvite);
    socket.on('leave-call', handleLeaveCall);
  });

  return io;
}

export default initializeSocketServer;
