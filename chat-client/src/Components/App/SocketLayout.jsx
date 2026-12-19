import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Outlet } from 'react-router';
import { Slide, ToastContainer } from 'react-toastify';
import { useWelcomeQuery } from '../../Hooks/Queries/useWelcomeQuery';
import { getStoredAccessToken } from '../../Apis/axiosConfig';

function SocketLayout() {
  const dispatch = useDispatch();
  const { data, isSuccess } = useWelcomeQuery(getStoredAccessToken());
  const socketToken = data?.data?.accessToken;

  // useEffect when the component has finished mounting to establish a websocket connection
  // Disconnect only when leaving both /welcome and /call

  useEffect(() => {
    if (isSuccess) {
      dispatch({ type: 'socket/connect', payload: socketToken });
    }

    return () => dispatch({ type: 'socket/disconnect' });
  }, [isSuccess, socketToken, dispatch]);

  return (
    <>
      <Outlet />
      <ToastContainer theme="dark" position="top-right" transition={Slide} />
    </>
  );
}

export default SocketLayout;
