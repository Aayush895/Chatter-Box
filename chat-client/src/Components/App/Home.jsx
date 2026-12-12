import { useContext, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import { ToastContainer, toast, Slide } from 'react-toastify';
import { useWelcomeQuery } from '../../Hooks/Queries/useWelcomeQuery';
import UserContext from '../../Context/UserContext';
import ChatList from './WelcomeDashboard/ChatList';
import WelcomeBanner from './WelcomeDashboard/WelcomeBanner';
import ChatLayout from './Message/ChatLayout';
import { getErrorMessage } from '../../../utitlity';

// TODO: Need to show an acknowledgement that the user loggedin successfully and need to add a loader b/w login and home page
function Home() {
  const { userInfo, setUserInfo } = useContext(UserContext);
  const navigate = useNavigate();
  const dispatch = useDispatch();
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

  const getStoredToken = () => {
    try {
      return JSON.parse(localStorage.getItem('accessToken'));
    } catch {
      return null;
    }
  };

  const accessToken = getStoredToken();

  const { data, isError, error, isSuccess } = useWelcomeQuery(accessToken);

  // UseEffect when there is an error
  useEffect(() => {
    if (isError) {
      const { status, description } = getErrorMessage(error);
      navigate('/', {
        state: {
          errorDescription: description,
          status: status,
        },
      });
      localStorage.removeItem('accessToken');
      setUserInfo({
        userName: '',
        email: '',
        accessToken: '',
      });
      return;
    }
  }, [isError, error]);

  // useEffect if the login is successful
  useEffect(() => {
    setUserInfo({
      ...userInfo,
      userName: data?.data?.userInfo?.userName,
      email: data?.data?.userInfo?.email,
      accessToken: data?.data?.accessToken,
    });
  }, [data]);

  // useEffect when the component has finished mounting to establish a websocket connection
  useEffect(() => {
    if (isSuccess) {
      dispatch({ type: 'socket/connect', payload: data?.data?.accessToken });
    }

    return () => {
      dispatch({ type: 'socket/disconnect' });
    };
  }, [isSuccess]);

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
            theme: 'colored',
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
            theme: 'colored',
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
    if (incomingCall) {
      navigate('/call');
      return;
    }
  }, [incomingCall]);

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
      <ToastContainer />
    </>
  );
}

export default Home;
