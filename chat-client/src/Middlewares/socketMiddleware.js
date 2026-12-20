import { io } from 'socket.io-client';
import { toast } from 'react-toastify';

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
            } else if (data?.status == 'blocked') {
              storeApi.dispatch({
                type: 'notifications/storeLastDeclinedRequestData',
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

          socket?.on('declining-invite', (data) => {
            storeApi.dispatch({
              type: 'calls/rejectInvite',
              payload: data.payload,
            });

            console.log('Logging after the invite was rejected: ', data);
          });

          socket?.on('starting-call', (data) => {
            storeApi.dispatch({
              type: 'calls/acceptInvite',
              payload: data.payload,
            });

            console.log('Logging after the invite was accepted: ', data);
          });

          socket?.on('call-ended-by-caller', (data) => {
            storeApi.dispatch({
              type: 'calls/callEndedByCaller',
              payload: data.payload,
            });

            console.log('Logging after the call was ended by the caller: ', data);
          });

          socket?.on('call-ended', (data) => {
            storeApi.dispatch({ type: 'calls/resetCallState' });

            console.log('Logging after the call ended: ', data);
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
            if (!response?.success) {
              toast.error('Could not accept the friend request. Please try again.');
            }

            console.log(
              'Logging message from the server for accepting friend request: ',
              response
            );
          });
          break;
        }

        case 'notifications/declineFriendRequest': {
          socket?.emit('friend-request:decline', action.payload, (response) => {
            if (!response?.success) {
              toast.error('Could not decline the friend request. Please try again.');
            }

            console.log(
              'Logging message from the server for declining friend request: ',
              response
            );
          });
          break;
        }

        case 'messages/sendMessage': {
          socket?.emit('send-message', action.payload, (response) => {
            if (!response?.success) {
              toast.error('Could not send the message. Please try again.');
            }

            console.log(
              'Logging message from the server for send-message event: ',
              response
            );
          });

          break;
        }

        case 'calls/callInvite': {
          socket?.emit('video-call-invite', action.payload, (response) => {
            if (!response?.success) {
              toast.error('Could not start the video call. Please try again.');
              return;
            }

            storeApi.dispatch({
              type: 'calls/isIncomingCallStatus',
              payload: response.data.payload,
            });
          });

          break;
        }

        case 'calls/declineCall': {
          socket?.emit('decline-call-invite', action.payload, (response) => {
            if (!response?.success) {
              toast.error('Could not decline the call. Please try again.');
            }

            console.log('Logging after declining call invite: ', response);
          });

          break;
        }

        case 'calls/joinCall': {
          socket?.emit('join-call-invite', action.payload, (response) => {
            if (!response?.success) {
              toast.error('Could not join the call. Please try again.');
            }

            console.log('Logging after the call invite is accepted: ', response);
          });

          break;
        }

        case 'calls/leaveCall': {
          socket?.emit('leave-call', action.payload, (response) => {
            if (!response?.success) {
              toast.error('Could not end the call. Please try again.');
            }

            console.log('Logging after leaving the call: ', response);
          });

          break;
        }

        case 'calls/callDeclinedByCaller': {
          socket?.emit('caller-decline-call', action.payload, (response) => {
            if (!response?.success) {
              toast.error('Could not end the call. Please try again.');
            }

            console.log('Logging after the call was ended by the caller: ', response);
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
