import { useState } from 'react';
import { useRegisterUserMutation } from '../../Hooks/Mutations/useRegisterUserMutation';
import { UserEmailSvg, UserNameSvg, UserPasswordSvg } from '../../Mocks/svgMocks';
import Button from '../Utils/Button';
import Header from '../Utils/Header';
import Input from '../Utils/Input';
import Loader from '../Utils/Loader';
import { getErrorMessage } from '../../../utitlity';
import { toast, Slide } from 'react-toastify';

function Signup({ setIsLogin }) {
  const [avatarFile, setAvatarFile] = useState(null);
  const [userInformation, setuserInformation] = useState({
    userName: '',
    email: '',
    password: '',
    confirmPassword: '',
    avatar: '',
  });

  const registerUserFn = useRegisterUserMutation(userInformation, avatarFile);

  function handleAvatarChange(e) {
    const file = e.target.files[0];
    if (!file) return;

    setAvatarFile(file);
  }

  function handleUserInformation(e) {
    const { id, value } = e.target;
    if (id == 'input-username') {
      setuserInformation({
        ...userInformation,
        userName: value,
      });
    } else if (id == 'input-password') {
      setuserInformation({
        ...userInformation,
        password: value,
      });
    } else if (id == 'input-confirm-password') {
      setuserInformation({
        ...userInformation,
        confirmPassword: value,
      });
    } else {
      setuserInformation({
        ...userInformation,
        email: value,
      });
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    registerUserFn.mutate(null, {
      onSuccess: () => {
        setuserInformation({
          userName: '',
          email: '',
          password: '',
          confirmPassword: '',
          avatar: '',
        });
        toast.success('User has been registered successfully', {
          position: 'top-right',
          autoClose: 2000,
          closeOnClick: true,
          pauseOnHover: true,
          theme: 'dark',
          transition: Slide,
        });
      },
      onError: function (error) {
        const { status, description } = getErrorMessage(error);
        toast.error(`${status}: ${description}`);
      },
    });
  }

  if (registerUserFn.isPending) {
    return <Loader isPending={registerUserFn.isPending} text={'Signing in...'} />;
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className="bg-[#14111F] w-full px-6 sm:px-10 lg:px-14 py-10 lg:py-14 flex flex-col items-center lg:items-start justify-center"
    >
      <Header
        headerText="Create your account"
        subHeaderText="Takes about 30 seconds. No credit card."
      />
      <div className="w-full sm:max-w-105">
        <div className="my-9">
          <label
            htmlFor="input-avatar"
            className="block text-xs font-medium text-[#9992AC] mb-1.5"
          >
            Avatar
          </label>
          <input
            id="input-avatar"
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="file-input file-input-lg w-full bg-[#1D1830] border-[#2C2640] rounded-[10px]"
          />
        </div>
        <Input
          id="input-username"
          label="Username"
          placeholder="Username"
          Svg={UserNameSvg}
          type="text"
          validator="[A-Za-z][A-Za-z0-9\-]*"
          title="Only letters, numbers or dash"
          minLength="3"
          maxLength="30"
          handleUserInformation={handleUserInformation}
          Hint={() => (
            <p>Must be 3 to 30 characters containing only letters, numbers or dash</p>
          )}
        />
        <Input
          id="input-email"
          label="Email"
          placeholder="mail@site.com"
          Svg={UserEmailSvg}
          type="email"
          validator="^[^\s@]+@[^\s@]+\.[^\s@]+$"
          handleUserInformation={handleUserInformation}
          Hint={() => <p>Enter valid email address</p>}
        />
        <Input
          id="input-password"
          label="Password"
          placeholder="At least 8 characters"
          Svg={UserPasswordSvg}
          type="password"
          validator="(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}"
          title="Must be more than 8 characters, including number, lowercase letter, uppercase letter"
          minLength="8"
          handleUserInformation={handleUserInformation}
          Hint={() => (
            <p>
              Must be more than 8 characters, including at least one number, one lowercase
              letter, one uppercase letter
            </p>
          )}
        />
        <Input
          id="input-confirm-password"
          label="Confirm password"
          placeholder="Type it again"
          Svg={UserPasswordSvg}
          type="password"
          validator="(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}"
          title="Must be more than 8 characters, including number, lowercase letter, uppercase letter"
          minLength="8"
          handleUserInformation={handleUserInformation}
          Hint={() => (
            <p>
              Must be more than 8 characters, including at least one number, one lowercase
              letter, one uppercase letter
            </p>
          )}
        />
      </div>
      <div className="mt-2 w-full sm:max-w-105">
        <fieldset disabled={registerUserFn.isPending} className="min-w-0">
          <Button btnText="Create account" />
        </fieldset>
        <p className="text-center text-[13.5px] text-[#9992AC] font-normal mt-5">
          Already have an account?{' '}
          <span
            className="text-[#FF6B4D] font-semibold cursor-pointer hover:underline"
            onClick={(e) => {
              e.stopPropagation();
              setIsLogin(true);
            }}
          >
            Log in
          </span>
        </p>
      </div>
    </form>
  );
}
export default Signup;
