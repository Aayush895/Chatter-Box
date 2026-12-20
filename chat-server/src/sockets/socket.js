import { Server } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import { jwtAuthSocketMiddleware } from '../middlewares/jwtAuthSocketMiddleware.js';
import {
  updateFriendshipStatusController,
  storeChatInformationController,
} from '../controllers/friends.controller.js';
import { acknowledgementCallback } from '../utils/socketUtils.js';
import { CLIENT_ENDPOINT } from '../config/serverConfig.js';

// Every user has a personal room so we can notify them on any of their open tabs.
const userRoom = userId => `user:${userId}`;

function initializeSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: CLIENT_ENDPOINT,
      credentials: true,
    },
  });

  // PeerJS ids exchanged for each call room: roomId -> { callerPeerId, joineePeerId }
  const roomPeerIds = new Map();

  io.use(jwtAuthSocketMiddleware);

  io.on('connection', socket => {
    const { userId } = socket.userInfo;

    console.log('ROOM ID: ', userId);
    socket.join(userRoom(userId));

    // ───────────────────────── Friends & chat events ─────────────────────────

    async function handleFriendRequestAccept(data, acknowledge) {
      try {
        const { senderId, receiverId, friendshipStatus } = data || {};

        if (!senderId || !receiverId || !friendshipStatus) {
          acknowledge({
            success: false,
            message:
              'senderId, receiverId and friendshipStatus are required to update a friend request',
          });
          return;
        }

        const response = await updateFriendshipStatusController({
          senderId,
          receiverId,
          friendshipStatus: typeof friendshipStatus == 'string' && friendshipStatus.toLowerCase(),
        });

        io.to(userRoom(senderId)).to(userRoom(receiverId)).emit('request-status', response);
        acknowledge({ success: true, data: response });
      } catch (error) {
        acknowledge(acknowledgementCallback(error));
      }
    }

    async function handleFriendRequestDecline(data, acknowledge) {
      return handleFriendRequestAccept({ ...data, friendshipStatus: 'blocked' }, acknowledge);
    }

    async function handleSendMessage(data, acknowledge) {
      try {
        const { senderId, receiverId, messageContent, messageType, attachmentURL, attachmentName } =
          data || {};

        if (!senderId || !receiverId || !messageContent || !messageType) {
          acknowledge({
            success: false,
            message:
              'senderId, receiverId, messageContent and messageType are required to send a message',
          });
          return;
        }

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
    }

    // ───────────────────────── Video call events ─────────────────────────

    // Caller starts a call: create the room, join it, and ring the receiver.
    async function handleVideoCallInvite(data, acknowledge) {
      try {
        const {
          senderId,
          senderName,
          senderAvatarUrl,
          receiverId,
          receiverName,
          receiverAvatarUrl,
          callerPeerId,
        } = data;

        if (!senderId || !receiverId) {
          acknowledge({
            success: false,
            message: 'senderId and receiverId are required to start a call',
          });
          return;
        }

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
      } catch (error) {
        acknowledge(acknowledgementCallback(error));
      }
    }

    // Receiver rejects the call: tell both sides and tear down the room.
    async function handleDeclineCallInvite(data, acknowledge) {
      try {
        const { callerId, joineeId, joineeName, roomId } = data;

        if (!callerId || !joineeId || !roomId) {
          acknowledge({
            success: false,
            message: 'callerId, joineeId and roomId are required to decline a call',
          });
          return;
        }

        io.to(userRoom(callerId))
          .to(userRoom(joineeId))
          .emit('declining-invite', {
            payload: { callerId, joineeId, roomId, isCallDeclined: true },
            message: 'Call was declined by ' + joineeName,
          });

        // A Socket.IO room is only removed when its last socket leaves it,
        // so make the caller's socket(s) leave to actually clean it up.
        io.in(userRoom(callerId)).socketsLeave(roomId);
        roomPeerIds.delete(roomId);

        acknowledge({
          success: true,
          data: '',
          message: 'Call initiated by sender was declined by ' + joineeName,
        });
      } catch (error) {
        acknowledge(acknowledgementCallback(error));
      }
    }

    // Receiver accepts: join the room, then send both users the call details.
    async function handleJoinCallInvite(data, acknowledge) {
      try {
        const {
          callerId,
          joineeId,
          callerName,
          joineeName,
          callerAvatarUrl,
          joineeAvatarUrl,
          roomId,
          joineePeerId,
        } = data;

        if (!callerId || !joineeId || !roomId) {
          acknowledge({
            success: false,
            message: 'callerId, joineeId and roomId are required to join a call',
          });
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
      } catch (error) {
        acknowledge(acknowledgementCallback(error));
      }
    }

    // Either participant hangs up: remove them from the room and notify the other.
    async function handleLeaveCall(data, acknowledge) {
      try {
        const { callerId, joineeId, roomId } = data || {};

        if (!callerId || !joineeId || !roomId) {
          acknowledge({
            success: false,
            message: 'callerId, joineeId and roomId are required to leave a call',
          });
          return;
        }

        // Only allow leaving a room if the current socket is actually a member of the provided roomId
        if (!socket.rooms.has(roomId)) {
          acknowledge({ success: false, message: 'You are not in this call room' });
          return;
        }

        // Remove both participants' sockets from the call room and clean the map
        io.in(userRoom(callerId)).socketsLeave(roomId);
        io.in(userRoom(joineeId)).socketsLeave(roomId);
        roomPeerIds.delete(roomId);

        // Notify both participants that the call has ended
        io.to(userRoom(callerId)).to(userRoom(joineeId)).emit('call-ended', {
          payload: { callerId, joineeId, roomId },
          message: 'The other participant left the call',
        });

        console.log(
          `[CALL] User left room ${roomId} | callerId=${callerId} | joineeId=${joineeId}`
        );

        acknowledge({
          success: true,
          data: { roomId },
          message: 'Left the call room',
        });
      } catch (error) {
        acknowledge(acknowledgementCallback(error));
      }
    }

    async function handleCallDeclinedByCaller(data, acknowledge) {
      try {
        const {
          callerName,
          joineeName,
          callerAvatarUrl,
          joineeAvatarUrl,
          callerId,
          joineeId,
          roomId,
        } = data || {};

        if (!callerId || !joineeId || !roomId) {
          acknowledge({
            success: false,
            message: 'callerId, joineeId and roomId are required to end a call',
          });
          return;
        }

        // Since the caller was the one who ended the call there is no one else other than the caller so we first remove the sockets for this caller then destroy the room
        io.in(userRoom(callerId)).socketsLeave(roomId);
        roomPeerIds.delete(roomId);

        io.to(userRoom(callerId)).to(userRoom(joineeId)).emit('call-ended-by-caller', {
          payload: { callerName, joineeName, callerId, joineeId, callerAvatarUrl, joineeAvatarUrl },
          message: 'Call was ended by the caller',
        });

        acknowledge({
          success: true,
          data: {},
          message: 'Call was ended by the caller',
        });
      } catch (error) {
        acknowledge(acknowledgementCallback(error));
      }
    }

    // ───────────────────────── Event registration ─────────────────────────

    socket.on('friend-request:accept', handleFriendRequestAccept);
    socket.on('friend-request:decline', handleFriendRequestDecline);
    socket.on('send-message', handleSendMessage);

    socket.on('video-call-invite', handleVideoCallInvite);
    socket.on('decline-call-invite', handleDeclineCallInvite);
    socket.on('join-call-invite', handleJoinCallInvite);
    socket.on('leave-call', handleLeaveCall);
    socket.on('caller-decline-call', handleCallDeclinedByCaller);
  });

  return io;
}

export default initializeSocketServer;
