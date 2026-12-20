import { ReasonPhrases, StatusCodes } from 'http-status-codes';
import { AppError, AppResponse } from '../utils/Request_Response_Classes.js';
import {
  sendFriendRequestService,
  showAllPendingRequestsService,
  updateFriendRequestStatusService,
  fetchUserFriendsService,
  storeChatInformationService,
} from '../services/friends.service.js';

// Protected route
export async function sendFriendRequest(req, res) {
  const senderUserName = req.userInfo.userName;
  const { receiverUserName } = req.body;

  if (!senderUserName || !receiverUserName) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      ReasonPhrases.BAD_REQUEST,
      'Sender or Receiver user name is missing!',
      ''
    );
  }

  // Send the username and receiver name to the service layer
  try {
    const requestServiceResponse = await sendFriendRequestService(senderUserName, receiverUserName);
    // Push the notification to the receiver of the friend request
    req.app.io
      .to(`user:${requestServiceResponse?.receiverDetails?.id}`)
      .emit('friend-request:received', {
        id: requestServiceResponse.id,
        senderId: requestServiceResponse.senderDetails.id,
        receiverId: requestServiceResponse.receiverDetails.id,
        senderName: requestServiceResponse.senderDetails.userName,
        receiverName: requestServiceResponse.receiverDetails.userName,
      });

    return res
      .status(StatusCodes.OK)
      .json(
        new AppResponse(
          StatusCodes.OK,
          ReasonPhrases.OK,
          'Friend request sent successfully!',
          '',
          requestServiceResponse
        )
      );
  } catch (error) {
    const status = error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
    return res
      .status(status)
      .json(
        new AppError(
          status,
          'Something went wrong while sending the request to the users',
          error.description || 'Cannot send friend request, please try again after sometime',
          error.message
        )
      );
  }
}

export async function showAllPendingRequests(req, res) {
  const userInfo = req.userInfo;
  try {
    const pendingRequestsServiceResponse = await showAllPendingRequestsService(userInfo.userId);

    return res
      .status(StatusCodes.OK)
      .json(
        new AppResponse(
          StatusCodes.OK,
          ReasonPhrases.OK,
          'Pending requests were fetched successfully!',
          '',
          pendingRequestsServiceResponse
        )
      );
  } catch (error) {
    const status = error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
    return res
      .status(status)
      .json(
        new AppError(
          status,
          'Could not fetch pending requests',
          'Not able to fetch the pending requests from the database',
          error.message
        )
      );
  }
}

export async function fetchUserFriendsController(req, res) {
  const id = req.userInfo.userId;
  if (!id) {
    return res
      .status(StatusCodes.BAD_REQUEST)
      .json(
        new AppError(StatusCodes.BAD_REQUEST, ReasonPhrases.BAD_REQUEST, 'User Id is missing!', '')
      );
  }

  try {
    const friends = await fetchUserFriendsService(id);

    return res
      .status(StatusCodes.OK)
      .json(
        new AppResponse(
          StatusCodes.OK,
          ReasonPhrases.OK,
          'Friends fetched successfully!',
          '',
          friends
        )
      );
  } catch (error) {
    const status = error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
    return res
      .status(status)
      .json(
        new AppError(
          status,
          'Something went wrong while fetching friends',
          'Cannot fetch friends, please try again after sometime',
          error.message
        )
      );
  }
}

export async function updateFriendshipStatusController({ senderId, receiverId, friendshipStatus }) {
  // TODO: Need to confirm if extra verification layer is needed or not for socket controllers
  return await updateFriendRequestStatusService({
    senderId,
    receiverId,
    friendshipStatus,
  });
}

export async function storeChatInformationController(
  senderId,
  receiverId,
  messageContent,
  messageType,
  attachmentURL = '',
  attachmentName = ''
) {
  return await storeChatInformationService(
    senderId,
    receiverId,
    messageContent,
    messageType,
    attachmentURL,
    attachmentName
  );
}
