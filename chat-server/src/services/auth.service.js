import { StatusCodes } from 'http-status-codes';
import {
  registerUser,
  loginUser,
  getUserById,
  getUserInformation,
  getUserPasswordById,
  updateUserInformation,
} from '../repository/authRepository.js';
import { comparePassword, hashPassword } from '../utils/authUtilities.js';
import { generateAccessToken, generateRefreshToken } from '../utils/jwts.js';
import {
  JWT_OPTIONS_FOR_REFRESH_TOKEN,
  JWT_SECRET,
  JWT_ACC_SECRET,
  JWT_OPTIONS_FOR_ACCESS_TOKEN,
} from '../config/serverConfig.js';

export async function signupService(userName, email, password, avatarUrl) {
  if (!userName || !password || !email) {
    const err = new Error(
      'Incoming request from the client is missing username, password or email'
    );
    err.statusCode = StatusCodes.BAD_REQUEST;
    throw err;
  }

  return registerUser(userName, email, password, avatarUrl);
}

export async function loginService(email, password) {
  if (!email || !password) {
    const err = new Error(
      'Incoming request from client is missing either email or password or both'
    );
    err.statusCode = StatusCodes.BAD_REQUEST;
    throw err;
  }

  const databaseResponseData = await loginUser(email, password);
  const refreshToken = generateRefreshToken(
    {
      userId: databaseResponseData.id,
      userName: databaseResponseData.userName,
      email: databaseResponseData.email,
    },
    JWT_SECRET,
    JWT_OPTIONS_FOR_REFRESH_TOKEN
  );

  const accessToken = generateAccessToken(
    {
      userId: databaseResponseData.id,
      userName: databaseResponseData.userName,
      email: databaseResponseData.email,
    },
    JWT_ACC_SECRET,
    JWT_OPTIONS_FOR_ACCESS_TOKEN
  );

  return {
    databaseResponseData,
    accessToken,
    refreshToken,
  };
}

export async function fetchUserByIdService(userId) {
  const user = await getUserById(userId);
  return {
    userId: user.id,
    userName: user.userName,
    email: user.email,
    avatarUrl: user.avatarUrl,
  };
}

export async function fetchUserInformationService(userName, email) {
  if (!email || !userName) {
    const err = new Error(
      'Either email or username is missing. Please provide the missing information to get the user information'
    );
    err.statusCode = StatusCodes.BAD_REQUEST;
    throw err;
  }

  const userInformation = await getUserInformation(userName, email);
  return userInformation;
}

const PASSWORD_PATTERN = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}$/;

export async function updateUserInformationService(userId, data) {
  if (!userId) {
    const err = new Error('Authenticated user id is missing');
    err.statusCode = StatusCodes.UNAUTHORIZED;
    throw err;
  }

  const { userName, email, avatarUrl, currentPassword, newPassword } = data || {};
  const updates = {};

  if (userName !== undefined) {
    const trimmedUserName = String(userName).trim();
    if (!trimmedUserName) {
      const err = new Error('Username cannot be empty');
      err.statusCode = StatusCodes.BAD_REQUEST;
      throw err;
    }
    updates.userName = trimmedUserName;
  }

  if (email !== undefined) {
    const trimmedEmail = String(email).trim();
    if (!trimmedEmail) {
      const err = new Error('Email cannot be empty');
      err.statusCode = StatusCodes.BAD_REQUEST;
      throw err;
    }
    updates.email = trimmedEmail;
  }

  if (avatarUrl !== undefined) {
    updates.avatarUrl = String(avatarUrl);
  }

  if (newPassword) {
    if (!currentPassword) {
      const err = new Error('Current password is required to set a new password');
      err.statusCode = StatusCodes.BAD_REQUEST;
      throw err;
    }

    if (!PASSWORD_PATTERN.test(newPassword)) {
      const err = new Error(
        'New password must be at least 8 characters and include uppercase, lowercase, and a number'
      );
      err.statusCode = StatusCodes.BAD_REQUEST;
      throw err;
    }

    const storedPassword = await getUserPasswordById(userId);
    const passwordMatches = await comparePassword(currentPassword, storedPassword);

    if (!passwordMatches) {
      const err = new Error('Current password is incorrect');
      err.statusCode = StatusCodes.BAD_REQUEST;
      throw err;
    }

    updates.password = await hashPassword(newPassword);
  }

  if (Object.keys(updates).length === 0) {
    const err = new Error('No profile fields were provided to update');
    err.statusCode = StatusCodes.BAD_REQUEST;
    throw err;
  }

  return updateUserInformation(userId, updates);
}
