import { useContext, useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { IoIosNotifications } from 'react-icons/io';
import { showNotification, hideNotification } from '../../../Slices/notificationSlice';
import { useFetchPendingRequests } from '../../../Hooks/Queries/useFetchPendingRequests';
import { useFetchFriendsList } from '../../../Hooks/Queries/useFetchFriendsList';
import { useFetchUsersQuery } from '../../../Hooks/Queries/useFetchUsersQuery';
import { useDebounceSearch } from '../../../Hooks/useDebounceSearch';
import UserContext from '../../../Context/UserContext';
import Notification from '../Notifications/Notification';
import UserCard from '../Utils/UserCard';
import SelfUserCard from '../Utils/SelfUserCard';
import SearchResultDialog from '../Utils/SearchResultDialog';
import EmptyFriendsList from './EmptyFriendsList';

function ChatList({ userId }) {
  const { userInfo } = useContext(UserContext);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [searchResultDialog, setSearchResultDialog] = useState(false);

  const isNotificationVisible = useSelector((state) => {
    return state.pendingRequestsNotification.isNotificationVisible;
  });
  const lastAcceptedRequestData = useSelector((state) => {
    return state.pendingRequestsNotification.lastAcceptedRequestData;
  });
  const lastDeclinedRequestData = useSelector((state) => {
    return state.pendingRequestsNotification.lastDeclinedRequestData;
  });

  const dispatch = useDispatch();

  const { pendingRequestData, hasRequestsLoaded, refetchPendingRequests } =
    useFetchPendingRequests(userInfo.accessToken);

  const { fetchedFriendsListData, refetchFriendsList } = useFetchFriendsList(
    userInfo.accessToken
  );

  const debouncedVal = useDebounceSearch(userSearchQuery);
  const { data, isLoading } = useFetchUsersQuery(debouncedVal, userInfo.accessToken);

  function handleSearchQuery(e) {
    const { value } = e.target;
    if (value.trim().length == 0) {
      setUserSearchQuery('');
      setSearchResultDialog(false);
      return;
    }
    setUserSearchQuery(value);
    setSearchResultDialog(true);
  }

  function handleShowNotification() {
    dispatch(showNotification());
    refetchPendingRequests();
  }

  function handleHideNotification() {
    dispatch(hideNotification());
  }

  useEffect(() => {
    if (userId) refetchFriendsList();
  }, [userId, lastAcceptedRequestData]);

  useEffect(() => {
    if (lastAcceptedRequestData || lastDeclinedRequestData) refetchPendingRequests();
  }, [lastAcceptedRequestData, lastDeclinedRequestData]);

  return (
    <div className="relative w-full md:w-[40%] lg:w-[35%] xl:w-[30%] h-screen border-r border-r-slate-800 px-5 py-2 bg-[#1A1628] flex flex-col">
      <div className="flex justify-between items-center mb-7">
        <div className="gap-2.5 flex items-center cursor-pointer">
          <span className="text-[22px] text-[#FF6B4D] rotate-180 inline-block">◡</span>
          <span className="font-['Fraunces',serif] italic font-semibold text-2xl tracking-[-0.01em]">
            Wisp
          </span>
        </div>
        <div
          className="relative flex items-center justify-center p-2 rounded-md cursor-pointer hover:bg-[#241E38]"
          onClick={handleShowNotification}
        >
          <IoIosNotifications className="text-lg" />
          {pendingRequestData && pendingRequestData.data?.length > 0 && (
            <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-[#FF6B4D] ring-2 ring-[#14111F]" />
          )}
        </div>
      </div>

      <Notification
        isVisible={isNotificationVisible}
        onClose={handleHideNotification}
        pendingRequestData={pendingRequestData?.data}
        isLoading={hasRequestsLoaded}
      />

      <div className="mb-5 w-full shrink-0">
        <label className="input w-full bg-transparent">
          <svg
            className="h-[1em] opacity-50 shrink-0"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
          >
            <g
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeWidth="2.5"
              fill="none"
              stroke="currentColor"
            >
              <circle cx="11" cy="11" r="8"></circle>
              <path d="m21 21-4.3-4.3"></path>
            </g>
          </svg>
          <input
            type="search"
            required
            placeholder="Search by username"
            onChange={handleSearchQuery}
          />
        </label>
        {userSearchQuery && userSearchQuery.length > 0 && searchResultDialog && (
          <SearchResultDialog
            users={data?.data}
            isLoading={isLoading}
            setSearchResultDialog={setSearchResultDialog}
          />
        )}
      </div>

      {fetchedFriendsListData && fetchedFriendsListData.data.length > 0 ? (
        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#2C2640]">
          {fetchedFriendsListData &&
            Array.isArray(fetchedFriendsListData.data) &&
            fetchedFriendsListData.data.length > 0 &&
            fetchedFriendsListData.data.map((friend) => (
              <div key={friend.id} className="shrink-0">
                <UserCard
                  friendUserName={friend.userName}
                  friendUserId={friend.id}
                  avatarUrl={friend.avatarUrl}
                  userId={userId}
                />
              </div>
            ))}
        </div>
      ) : (
        <EmptyFriendsList />
      )}

      <SelfUserCard userInfo={userInfo} />
    </div>
  );
}

export default ChatList;
