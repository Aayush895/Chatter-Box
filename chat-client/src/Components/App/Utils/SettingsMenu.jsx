import { useContext, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router';
import { IoIosSettings, IoIosPerson, IoIosLogOut } from 'react-icons/io';
import { useFetchUserInformation } from '../../../Hooks/Queries/useFetchUserInfomation';
import UserContext from '../../../Context/UserContext';
import { clearStoredAccessToken } from '../../../Apis/axiosConfig';
import { logoutUser } from '../../../Apis/authApi';
import { resetMessages } from '../../../Slices/messagesSlice';
import { resetNotifications } from '../../../Slices/notificationSlice';
import { resetCallState } from '../../../Slices/callSlice';
import EditProfile from '../../Auth/EditProfile';

function SettingsMenu() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { userInfo, setUserInfo } = useContext(UserContext);

  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const { userProfileInformation, refetchUserProfileInfo, isFetching, isError, error } =
    useFetchUserInformation({
      userName: userInfo.userName,
      email: userInfo.email,
    });

  function handleShowSettingsMenu() {
    setShowSettingsMenu((prev) => !prev);
  }

  async function handleLogout() {
    try {
      await logoutUser();
    } catch {
      // Even if the server call fails, clear the local session below.
    } finally {
      clearStoredAccessToken();
      dispatch(resetMessages());
      dispatch(resetNotifications());
      dispatch(resetCallState());
      setUserInfo({
        userId: null,
        userName: '',
        email: '',
        accessToken: '',
      });
      navigate('/', { replace: true });
    }
  }

  function handleUserModal() {
    setIsEditProfileOpen(true);
    setShowSettingsMenu(false);
    refetchUserProfileInfo();
  }

  return (
    <>
      <div className={`dropdown dropdown-top ${showSettingsMenu ? 'dropdown-open' : ''}`}>
        <button
          type="button"
          onClick={handleShowSettingsMenu}
          className="btn btn-ghost btn-sm btn-circle"
        >
          <IoIosSettings className="text-lg shrink-0" />
        </button>
        {showSettingsMenu && (
          <ul
            tabIndex={-1}
            className="dropdown-content menu bg-[#241E38] rounded-box z-1 w-52 p-2 mb-2 shadow-sm border border-[#2C2640]"
          >
            <li>
              <button type="button" onClick={handleUserModal}>
                <IoIosPerson className="text-lg shrink-0" />
                Edit Profile
              </button>
            </li>
            <li>
              <button type="button" onClick={handleLogout}>
                <IoIosLogOut className="text-lg shrink-0" />
                Logout
              </button>
            </li>
          </ul>
        )}
      </div>
      {isEditProfileOpen && (
        <EditProfile
          userProfileInformation={userProfileInformation}
          isLoading={isFetching}
          isError={isError}
          error={error}
          onClose={() => setIsEditProfileOpen(false)}
        />
      )}
    </>
  );
}

export default SettingsMenu;
