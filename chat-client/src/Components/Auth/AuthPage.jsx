import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Slide, ToastContainer, toast } from 'react-toastify';
import BrandPanel from './BrandPanel';
import Registration from './Registration';

function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const locationState = location?.state;
    if (locationState?.status && locationState?.errorDescription) {
      toast.error(`${locationState.status}: ${locationState.errorDescription}`, {
        position: 'top-right',
        autoClose: 3000,
        closeOnClick: true,
        pauseOnHover: true,
        theme: 'dark',
        transition: Slide,
      });

      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location]);
  return (
    <>
      <div className="flex flex-col lg:flex-row w-full min-h-screen bg-[#14111F]">
        <BrandPanel />
        <div className="divider divider-horizontal hidden lg:flex m-0"></div>
        <Registration />
      </div>
      <ToastContainer theme="dark" position="top-right" transition={Slide} />
    </>
  );
}
export default AuthPage;
