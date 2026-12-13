import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Outlet } from 'react-router';
import { useWelcomeQuery } from '../../Hooks/Queries/useWelcomeQuery';

function getStoredToken() {
  try {
    return JSON.parse(localStorage.getItem('accessToken'));
  } catch {
    return null;
  }
}

function SocketLayout() {
  const dispatch = useDispatch();
  const { data, isSuccess } = useWelcomeQuery(getStoredToken());
  const socketToken = data?.data?.accessToken;

  // useEffect when the component has finished mounting to establish a websocket connection
  // Disconnect only when leaving both /welcome and /call

  useEffect(() => {
    if (isSuccess) {
      dispatch({ type: 'socket/connect', payload: socketToken });
    }

    return () => dispatch({ type: 'socket/disconnect' });
  }, [isSuccess, socketToken, dispatch]);

  return <Outlet />;
}

export default SocketLayout;
