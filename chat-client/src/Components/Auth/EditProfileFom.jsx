import { useContext, useState } from 'react';
import { toast, Slide } from 'react-toastify';
import { FiUser, FiMail, FiLock } from 'react-icons/fi';
import { getInitials, getErrorMessage } from '../../../utitlity';
import { useUpdateUserProfileMutation } from '../../Hooks/Mutations/useUpdateUserProfileMutation';
import UserContext from '../../Context/UserContext';

function EditProfileForm({ profile, onClose }) {
  const { userInfo } = useContext(UserContext);
  const updateProfileMutation = useUpdateUserProfileMutation();

  const [formValues, setFormValues] = useState({
    userName: profile.userName ?? '',
    email: profile.email ?? '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(profile.avatarUrl ?? '');
  const [formError, setFormError] = useState('');

  function handleChange(event) {
    const { name, value } = event.target;
    setFormValues((previous) => ({ ...previous, [name]: value }));
  }

  function handleAvatarChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFormError('Please choose an image file for your profile photo');
      event.target.value = '';
      return;
    }

    setFormError('');
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (formValues.newPassword || formValues.confirmPassword) {
      if (!formValues.currentPassword) {
        setFormError('Current password is required to set a new password');
        return;
      }

      if (formValues.newPassword !== formValues.confirmPassword) {
        setFormError('New password and confirm password do not match');
        return;
      }
    }

    setFormError('');

    const profileData = {
      userName: formValues.userName,
      email: formValues.email,
    };

    if (formValues.newPassword) {
      profileData.currentPassword = formValues.currentPassword;
      profileData.newPassword = formValues.newPassword;
    }

    updateProfileMutation.mutate(
      {
        accessToken: userInfo.accessToken,
        profileData,
        avatarFile,
      },
      {
        onSuccess: () => {
          toast.success('Profile updated successfully', {
            position: 'top-right',
            autoClose: 2000,
            closeOnClick: true,
            pauseOnHover: true,
            theme: 'dark',
            transition: Slide,
          });
          onClose();
        },
        onError: (error) => {
          const { status, description } = getErrorMessage(error);
          toast.error(`${status}: ${description}`);
        },
      }
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="mb-5 flex items-center gap-4">
        {avatarPreview ? (
          <img
            src={avatarPreview}
            alt="Profile preview"
            className="w-16 h-16 rounded-full object-cover border border-[#2C2640]"
          />
        ) : (
          <div className="w-16 h-16 rounded-full bg-[#2C2640] flex items-center justify-center text-sm font-semibold text-slate-300">
            {getInitials(profile.userName)}
          </div>
        )}
        <label className="btn btn-sm bg-[#1D1830] border-[#2C2640] text-[#F3F1F7] hover:bg-[#241E38] rounded-[10px] normal-case">
          Change photo
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleAvatarChange}
          />
        </label>
        {avatarFile && (
          <span className="text-xs text-[#9992AC] truncate max-w-32">
            {avatarFile.name}
          </span>
        )}
      </div>

      <div className="mb-4">
        <label className="block text-xs font-medium text-[#9992AC] mb-1.5">
          Username
        </label>
        <label className="input w-full bg-[#1D1830] border-[#2C2640] focus-within:border-[#FF6B4D] rounded-[10px] gap-2">
          <FiUser className="text-[#6B6480] shrink-0" />
          <input
            type="text"
            name="userName"
            placeholder="Username"
            autoComplete="username"
            value={formValues.userName}
            onChange={handleChange}
            className="text-[13px] text-[#F3F1F7] placeholder:text-[#6B6480]"
          />
        </label>
      </div>

      <div className="mb-4">
        <label className="block text-xs font-medium text-[#9992AC] mb-1.5">Email</label>
        <label className="input w-full bg-[#1D1830] border-[#2C2640] focus-within:border-[#FF6B4D] rounded-[10px] gap-2">
          <FiMail className="text-[#6B6480] shrink-0" />
          <input
            type="email"
            name="email"
            placeholder="mail@site.com"
            autoComplete="email"
            value={formValues.email}
            onChange={handleChange}
            className="text-[13px] text-[#F3F1F7] placeholder:text-[#6B6480]"
          />
        </label>
      </div>

      <div className="mt-5 mb-3">
        <h4 className="text-xs font-medium uppercase tracking-wide text-[#9992AC]">
          Change password
        </h4>
        <p className="text-[11px] text-[#6B6480] mt-1">
          Leave these fields blank if you do not want to change your password.
        </p>
      </div>

      <div className="mb-4">
        <label className="block text-xs font-medium text-[#9992AC] mb-1.5">
          Current password
        </label>
        <label className="input w-full bg-[#1D1830] border-[#2C2640] focus-within:border-[#FF6B4D] rounded-[10px] gap-2">
          <FiLock className="text-[#6B6480] shrink-0" />
          <input
            type="password"
            name="currentPassword"
            placeholder="Current password"
            autoComplete="current-password"
            value={formValues.currentPassword}
            onChange={handleChange}
            className="text-[13px] text-[#F3F1F7] placeholder:text-[#6B6480]"
          />
        </label>
      </div>

      <div className="mb-4">
        <label className="block text-xs font-medium text-[#9992AC] mb-1.5">
          New password
        </label>
        <label className="input w-full bg-[#1D1830] border-[#2C2640] focus-within:border-[#FF6B4D] rounded-[10px] gap-2">
          <FiLock className="text-[#6B6480] shrink-0" />
          <input
            type="password"
            name="newPassword"
            placeholder="At least 8 characters"
            autoComplete="new-password"
            value={formValues.newPassword}
            onChange={handleChange}
            className="text-[13px] text-[#F3F1F7] placeholder:text-[#6B6480]"
          />
        </label>
      </div>

      <div className="mb-4">
        <label className="block text-xs font-medium text-[#9992AC] mb-1.5">
          Confirm new password
        </label>
        <label className="input w-full bg-[#1D1830] border-[#2C2640] focus-within:border-[#FF6B4D] rounded-[10px] gap-2">
          <FiLock className="text-[#6B6480] shrink-0" />
          <input
            type="password"
            name="confirmPassword"
            placeholder="Type the new password again"
            autoComplete="new-password"
            value={formValues.confirmPassword}
            onChange={handleChange}
            className="text-[13px] text-[#F3F1F7] placeholder:text-[#6B6480]"
          />
        </label>
      </div>

      {formError && <p className="text-xs text-[#E5484D] mb-4">{formError}</p>}

      <div className="mt-6 flex gap-3 sm:justify-end">
        <button
          type="button"
          onClick={onClose}
          className="btn flex-1 sm:flex-none bg-transparent border border-[#2C2640] text-[#F3F1F7] hover:bg-[#241E38] rounded-[10px] normal-case"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={updateProfileMutation.isPending}
          className="btn flex-1 sm:flex-none bg-[#FF6B4D] hover:opacity-90 text-[#2A1108] border-0 rounded-[10px] font-semibold normal-case disabled:opacity-50"
        >
          {updateProfileMutation.isPending ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
export default EditProfileForm;
