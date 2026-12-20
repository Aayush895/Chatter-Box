import { fetchUsersRepository } from '../repository/appRepository.js';
import { fetchBlockedFriendshipsRepository } from '../repository/friendsRepository.js';
import { StatusCodes } from 'http-status-codes';

export async function fetchUsersService(searchQuery, currentUserId) {
  const searchResults = await fetchUsersRepository(searchQuery);
  if (!searchResults) {
    const error = new Error('Something went wrong when searching in DB, please try again later!');

    error.statusCode = StatusCodes.BAD_REQUEST;
    throw error;
  }

  const users = searchResults.map((user) =>
    typeof user.toJSON === 'function' ? user.toJSON() : { ...user }
  );
  const blockedFriendships = await fetchBlockedFriendshipsRepository(
    currentUserId,
    users.map((user) => user.id)
  );

  return users.map(({ id, ...user }) => {
    const isBlocked = blockedFriendships.some(
      (friendship) =>
        (friendship.requesterId == currentUserId && friendship.receiverId == id) ||
        (friendship.receiverId == currentUserId && friendship.requesterId == id)
    );

    return { ...user, friendshipStatus: isBlocked ? 'blocked' : null };
  });
}
