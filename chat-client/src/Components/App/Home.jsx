import { useContext, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useSelector } from 'react-redux';
import { ToastContainer, toast, Slide } from 'react-toastify';
import { useWelcomeQuery } from '../../Hooks/Queries/useWelcomeQuery';
import UserContext from '../../Context/UserContext';
import ChatList from './WelcomeDashboard/ChatList';
import WelcomeBanner from './WelcomeDashboard/WelcomeBanner';
import ChatLayout from './Message/ChatLayout';
import { getStoredAccessToken, setStoredAccessToken } from '../../Apis/axiosConfig';

// TODO: Need to show an acknowledgement that the user loggedin successfully and need to add a loader b/w login and home page
function Home() {
  const { userInfo, setUserInfo } = useContext(UserContext);
  const navigate = useNavigate();
  const incomingRequestState = useSelector(
    (state) => state.pendingRequestsNotification.incomingRequest
  );

  const lastAcceptedRequestState = useSelector(
    (state) => state.pendingRequestsNotification.lastAcceptedRequestData
  );

  const isMessageComponentVisible = useSelector(
    (state) => state.messages.isMessageComponentVisible
  );

  const incomingCall = useSelector((state) => state.calls.isIncomingCall);
  const isCallInviteAccepted = useSelector((state) => state.calls.isCallInviteAccepted);
  const joineeId = useSelector((state) => state.calls.joineeId);

  const accessToken = getStoredAccessToken();

  const { data, isError, error } = useWelcomeQuery(accessToken);

  // Clear the in-memory session when the backend rejects the credentials.
  useEffect(() => {
    if (isError && error?.response?.status === 401) {
      setUserInfo({
        userId: null,
        userName: '',
        email: '',
        avatarUrl: '',
        accessToken: '',
      });
    }
  }, [isError, error]);

  // useEffect if the login is successful
  useEffect(() => {
    if (!data?.data) return;

    setStoredAccessToken(data.data.accessToken);
    setUserInfo({
      ...userInfo,
      userId: data.data.userInfo?.userId,
      userName: data.data.userInfo?.userName,
      email: data.data.userInfo?.email,
      accessToken: data.data.accessToken,
      avatarUrl: data.data.userInfo?.avatarUrl,
    });
  }, [data]);

  // If the request was successfully sent & accepted or declined, then this effect will run
  useEffect(() => {
    if (lastAcceptedRequestState) {
      if (userInfo.userName === lastAcceptedRequestState.requester.userName) {
        toast.success(
          `${lastAcceptedRequestState.receiver.userName} accepted your friend request`,
          {
            position: 'top-right',
            autoClose: 2000,
            closeOnClick: true,
            pauseOnHover: true,
            theme: 'dark',
            transition: Slide,
          }
        );
      } else {
        toast.success(
          `You accepted ${lastAcceptedRequestState.requester.userName}'s friend request`,
          {
            position: 'top-right',
            autoClose: 2000,
            closeOnClick: true,
            pauseOnHover: true,
            theme: 'dark',
            transition: Slide,
          }
        );
      }

      return;
    }

    if (
      incomingRequestState &&
      Array.isArray(incomingRequestState) &&
      incomingRequestState.length > 0
    ) {
      toast.success(
        `${incomingRequestState[incomingRequestState.length - 1].senderName} sent a connection request`,
        {
          position: 'top-right',
          autoClose: 2000,
          closeOnClick: true,
          pauseOnHover: true,
          theme: 'colored',
          transition: Slide,
        }
      );

      return;
    }
  }, [incomingRequestState, lastAcceptedRequestState]);

  // If a video call has been initiated by the caller, then the user / joinee is redirected to the '/call' route
  useEffect(() => {
    if (incomingCall && joineeId == data?.data?.userInfo?.userId) {
      navigate('/call');
      return;
    }

    // if (joineeId == data?.data?.userInfo?.userId && isCallInviteAccepted) {
    //   navigate('/call');
    //   return;
    // }
  }, [incomingCall, joineeId, isCallInviteAccepted]);

  return (
    <>
      <div className="flex flex-col lg:flex-row justify-between items-stretch bg-[#14111F] min-h-screen w-full">
        <ChatList userId={data?.data?.userInfo?.userId} />
        {isMessageComponentVisible ? (
          <ChatLayout />
        ) : (
          <WelcomeBanner username={data?.data?.userInfo?.userName} />
        )}
      </div>
      <ToastContainer theme="dark" position="top-right" transition={Slide} />
    </>
  );
}

export default Home;
