import EditProfileForm from './EditProfileFom';
import { getErrorMessage } from '../../../utitlity';

function EditProfile({ userProfileInformation, isLoading, isError, error, onClose }) {
  const profile = userProfileInformation?.data ?? userProfileInformation;
  const errorMessage = isError && error ? getErrorMessage(error) : null;

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true">
      <div className="modal-box w-full max-w-md bg-[#1A1628] border border-[#2C2640] rounded-2xl p-5 sm:p-7 text-[#F3F1F7]">
        <h3 className="font-['Fraunces',serif] text-2xl font-medium mb-6">
          Edit your profile
        </h3>

        {profile ? (
          <EditProfileForm
            key={profile.id ?? profile.userName ?? 'profile'}
            profile={profile}
            onClose={onClose}
          />
        ) : (
          <>
            {isLoading && <p className="text-sm text-[#9992AC]">Loading profile…</p>}

            {errorMessage && !isLoading && (
              <p className="text-sm text-[#E5484D]">
                {errorMessage.status}: {errorMessage.description}
              </p>
            )}

            <div className="mt-6 flex gap-3 sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="btn flex-1 sm:flex-none bg-transparent border border-[#2C2640] text-[#F3F1F7] hover:bg-[#241E38] rounded-[10px] normal-case"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled
                className="btn flex-1 sm:flex-none bg-[#FF6B4D] text-[#2A1108] border-0 rounded-[10px] font-semibold normal-case disabled:opacity-50"
              >
                Save changes
              </button>
            </div>
          </>
        )}
      </div>
      <button
        type="button"
        className="modal-backdrop"
        onClick={onClose}
        aria-label="Close edit profile"
      >
        Close
      </button>
    </div>
  );
}

export default EditProfile;
