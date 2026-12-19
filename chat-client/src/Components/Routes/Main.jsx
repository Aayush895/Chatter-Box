import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router';
import { useHealthQuery } from '../../Hooks/Queries/useHealthQuery';
import UserContext from '../../Context/UserContext';
import ApiErrorContext from '../../Context/ApiErrorContext';
import App from '../../App';
import Home from '../App/Home';
import SocketLayout from '../App/SocketLayout';
import AppLoader from '../AppLoader';
import { getErrorMessage } from '../../../utitlity';
import AppError from '../AppError';
import IncomingCall from '../App/Call/IncomingCall';
import {
  clearStoredAccessToken,
  getStoredAccessToken,
  hasStoredSession,
  setStoredAccessToken,
} from '../../Apis/axiosConfig';
import { refreshAccessToken } from '../../Apis/authApi';

function AuthSession() {
  const navigate = useNavigate();
  const location = useLocation();
  const hasBootstrapped = useRef(false);

  // Any protected request that comes back as 401 sends the user back to login.
  useEffect(() => {
    function handleUnauthorized(event) {
      if (window.location.pathname === '/') return;

      navigate('/', {
        replace: true,
        state: {
          status: 'Unauthorized',
          errorDescription:
            event.detail?.description || 'Your session has expired. Please log in again.',
        },
      });
    }

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [navigate]);

  // Restore an existing session on a hard refresh of the login page.
  useEffect(() => {
    if (hasBootstrapped.current) return;
    hasBootstrapped.current = true;

    async function restoreSession() {
      if (location.pathname !== '/') return;

      if (getStoredAccessToken()) {
        navigate('/welcome', { replace: true });
        return;
      }

      if (!hasStoredSession()) return;

      try {
        const response = await refreshAccessToken();
        const newAccessToken = response?.data;

        if (!newAccessToken) return;

        setStoredAccessToken(newAccessToken);
        navigate('/welcome', { replace: true });
      } catch {
        clearStoredAccessToken();
      }
    }

    restoreSession();
  }, [location.pathname, navigate]);

  return null;
}

function Main() {
  const [userInfo, setUserInfo] = useState({
    userId: null,
    userName: '',
    email: '',
    avatarUrl: '',
    accessToken: '',
  });

  const [apiError, setApiError] = useState({
    status: '',
    description: '',
  });

  const { isLoading, isError, error, refetch, isFetching } = useHealthQuery();
  if (isLoading) return <AppLoader />;

  if (isError) {
    const { status, description } = getErrorMessage(error);
    return (
      <AppError
        status={status}
        description={description}
        onRetry={refetch}
        isRetrying={isFetching}
      />
    );
  }

  return (
    <BrowserRouter>
      <AuthSession />
      <ApiErrorContext value={{ apiError, setApiError }}>
        <UserContext value={{ userInfo, setUserInfo }}>
          <Routes>
            <Route path="/" element={<App />} />
            <Route element={<SocketLayout />}>
              <Route path="/welcome" element={<Home />} />
              <Route path="/call" element={<IncomingCall />} />
            </Route>
          </Routes>
        </UserContext>
      </ApiErrorContext>
    </BrowserRouter>
  );
}

export default Main;
