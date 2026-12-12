import { io } from 'socket.io-client';

export function socketMiddleware(url) {
  return (storeApi) => {
    let socket = null;

    return (next) => (action) => {
      switch (action.type) {
        case 'socket/connect': {
          if (socket) break;

          socket = io(url, {
            auth: {
              accessToken: action.payload,
            },
          });

          socket?.on('friend-request:received', (data) => {
            storeApi.dispatch({
              type: 'notifications/getIncomingRequestData',
              payload: data,
            });
          });

          socket?.on('request-status', (data) => {
            if (data?.status == 'accepted') {
              storeApi.dispatch({
                type: 'notifications/storeLastAcceptedRequestedData',
                payload: data,
              });
            }
          });

          socket?.on('receive-message', (data) => {
            if (
              data?.senderInformation?.senderId == storeApi.getState().messages.receiverId
            ) {
              storeApi.dispatch({
                type: 'messages/getReceivedMessage',
                payload: data.messageContent,
              });
            }

            console.log('RECIEVER MESSAGE DATA: ', data);
          });

          socket?.on('incoming-video-call', (data) => {
            storeApi.dispatch({
              type: 'calls/isIncomingCallStatus',
              payload: data.payload,
            });
          });

          socket.on('connect_error', (err) => {
            console.log(`connect_error due to ${err.message}`);
          });
          break;
        }

        case 'socket/disconnect': {
          socket?.disconnect();
          socket = null;
          break;
        }

        // Similarly, if you want to emit any action from client side add it in case

        case 'notifications/acceptFriendRequest': {
          socket?.emit('friend-request:accept', action.payload, (response) => {
            console.log(
              'Logging message from the server for accepting friend request: ',
              response
            );
          });
          break;
        }

        case 'messages/sendMessage': {
          socket?.emit('send-message', action.payload, (response) => {
            console.log(
              'Logging message from the server for send-message event: ',
              response
            );
          });

          break;
        }

        case 'calls/callInvite': {
          socket?.emit('video-call-invite', action.payload, (response) => {
            console.log('Logging message from the server side: ', response);
          });

          break;
        }

        default:
          break;
      }

      next(action);
    };
  };
}
