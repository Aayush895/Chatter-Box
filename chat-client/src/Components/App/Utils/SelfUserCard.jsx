import { getInitials } from '../../../../utitlity';
import SettingsMenu from './SettingsMenu';

function SelfUserCard({ userInfo }) {
  const initials = getInitials(userInfo.userName);
  return (
    <div className="flex justify-between items-center shrink-0 py-2">
      <div className="flex items-center min-w-0">
        {userInfo?.avatarUrl ? (
          <img
            src={userInfo?.avatarUrl}
            alt={userInfo?.userName}
            className="w-11 h-11 rounded-full object-cover"
          />
        ) : (
          <div className="border border-[#2C2640] w-17.5 h-17.5 rounded-full flex items-center justify-center shrink-0 text-xs text-center leading-none bg-[#2C2640]">
            {initials}
          </div>
        )}

        <div className="ml-5 min-w-0">
          <p className="truncate">{userInfo.userName}</p>
        </div>
      </div>
      <SettingsMenu />
    </div>
  );
}

export default SelfUserCard;
