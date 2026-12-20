import { StatusCodes } from 'http-status-codes';
import { fetchUserDetails } from '../repository/appRepository.js';
import {
  fetchUserFriendsRepository,
  fetchBlockedFriendshipsRepository,
  sendFriendRequestRepository,
  showAllPendingRequestsRepository,
  storeChatInformationRepository,
  updateFriendshipStatusRepository,
} from '../repository/friendsRepository.js';

export async function sendFriendRequestService(senderUserName, receiverUserName) {
  const fetchSenderDetails = await fetchUserDetails(senderUserName);
  const fetchReceiverDetails = await fetchUserDetails(receiverUserName);

  if (fetchSenderDetails.id == fetchReceiverDetails.id) {
    const error = new Error(`Invalid Request! Please try again`);
    error.statusCode = StatusCodes.BAD_REQUEST;
    throw error;
  }

  const blockedFriendships = await fetchBlockedFriendshipsRepository(fetchSenderDetails.id, [
    fetchReceiverDetails.id,
  ]);
  if (blockedFriendships.length > 0) {
    const error = new Error('This user previously declined your request');
    error.statusCode = StatusCodes.CONFLICT;
    error.description = 'This user previously declined your request';
    throw error;
  }

  // Send both userdetails to the the friendship table
  const friendRequestResponse = await sendFriendRequestRepository(
    fetchSenderDetails,
    fetchReceiverDetails
  );

  if (!friendRequestResponse) {
    const error = new Error(`Couldn't send friend request, please try again later`);
    error.statusCode = StatusCodes.INTERNAL_SERVER_ERROR;
    throw error;
  }

  const responseData = {
    sentRequestData: friendRequestResponse,
    senderDetails: {
      id: fetchSenderDetails.id,
      userName: fetchSenderDetails.userName,
      email: fetchSenderDetails.email,
      lastSeen: fetchSenderDetails.lastSeen,
    },
    receiverDetails: {
      id: fetchReceiverDetails.id,
      userName: fetchReceiverDetails.userName,
      email: fetchReceiverDetails.email,
      lastSeen: fetchReceiverDetails.lastSeen,
    },
  };

  return responseData;
}

export async function showAllPendingRequestsService(userId) {
  const allPendingRequests = await showAllPendingRequestsRepository(userId);

  if (!allPendingRequests) {
    const error = new Error(`Could not fetch pending requests`);
    error.statusCode = StatusCodes.INTERNAL_SERVER_ERROR;
    throw error;
  }

  return allPendingRequests;
}

export async function updateFriendRequestStatusService({ senderId, receiverId, friendshipStatus }) {
  const updatedFriendshipStatus = await updateFriendshipStatusRepository({
    senderId,
    receiverId,
    friendshipStatus,
  });

  if (!updatedFriendshipStatus) {
    const error = new Error(`Friend request was not found`);
    error.statusCode = StatusCodes.NOT_FOUND;
    throw error;
  }

  return updatedFriendshipStatus;
}

export async function fetchUserFriendsService(userId) {
  const friendsList = await fetchUserFriendsRepository(userId);
  if (!friendsList) {
    const error = new Error(`Could not fetch users friends from the DB`);
    error.statusCode = StatusCodes.INTERNAL_SERVER_ERROR;
    throw error;
  }

  return friendsList;
}

export async function storeChatInformationService(
  senderId,
  receiverId,
  messageContent,
  messageType,
  attachmentURL,
  attachmentName
) {
  const storedChatResponse = await storeChatInformationRepository(
    senderId,
    receiverId,
    messageContent,
    messageType,
    attachmentURL,
    attachmentName
  );

  if (!storedChatResponse) {
    const error = new Error('Failed to store chat');
    error.statusCode = StatusCodes.INTERNAL_SERVER_ERROR;
    throw error;
  }

  return storedChatResponse;
}
