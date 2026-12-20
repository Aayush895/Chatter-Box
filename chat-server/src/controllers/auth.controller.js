import fs from 'fs';
import { ReasonPhrases, StatusCodes } from 'http-status-codes';
import cloudinary from '../config/cloudinaryConfig.js';
import { AppError, AppResponse } from '../utils/Request_Response_Classes.js';
import {
  signupService,
  loginService,
  fetchUserInformationService,
  updateUserInformationService,
} from '../services/auth.service.js';

export async function signupController(req, res) {
  const { userName, password, email } = req.body;
  try {
    if (!userName || !password || !email) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json(
          new AppError(
            StatusCodes.BAD_REQUEST,
            ReasonPhrases.BAD_REQUEST,
            'Missing username, password or email. Please check once then try again later!',
            'Incoming request from the client is missing username, password or email'
          )
        );
    }

    let avatarUrl;
    if (req.file) {
      const uploadResult = await cloudinary.uploader.upload(req.file.path, {
        resource_type: 'image',
      });
      avatarUrl = uploadResult.secure_url;
    }

    const signupServiceResponse = await signupService(userName, email, password, avatarUrl);
    return res
      .status(StatusCodes.CREATED)
      .json(
        new AppResponse(
          StatusCodes.CREATED,
          ReasonPhrases.CREATED,
          'User was registered successfully!',
          '',
          signupServiceResponse
        )
      );
  } catch (error) {
    // Distinguish known errors (e.g. duplicate email) from unexpected ones
    const status = error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
    return res
      .status(status)
      .json(
        new AppError(
          status,
          error.reasonPhrase || ReasonPhrases.INTERNAL_SERVER_ERROR,
          'Something went wrong on signup',
          error.message
        )
      );
  } finally {
    if (req.file) {
      await fs.promises.unlink(req.file.path).catch(() => {});
    }
  }
}

export async function loginController(req, res) {
  const { email, password } = req.body;

  try {
    if (!email || !password) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json(
          new AppError(
            StatusCodes.BAD_REQUEST,
            ReasonPhrases.BAD_REQUEST,
            'Credentials not provided, please provide the required credentials and try again!',
            'Incoming request missing either Email or Password or both'
          )
        );
    }

    const { databaseResponseData, accessToken, refreshToken } = await loginService(email, password);

    const options = {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.COOKIE_SECURE == 'true',
      path: '/',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    };

    databaseResponseData.dataValues.accessToken = accessToken;
    return res
      .status(StatusCodes.OK)
      .cookie('refreshToken', refreshToken, options)
      .json(
        new AppResponse(
          StatusCodes.OK,
          ReasonPhrases.OK,
          'User was logged in successfully',
          '',
          databaseResponseData
        )
      );
  } catch (error) {
    const status = error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
    return res
      .status(status)
      .json(
        new AppError(
          status,
          error.reasonPhrase || ReasonPhrases.INTERNAL_SERVER_ERROR,
          'Something went wrong on login',
          error.message
        )
      );
  }
}

export async function logoutController(req, res) {
  // Clear the refresh-token cookie using the same options it was set with.
  return res
    .status(StatusCodes.OK)
    .clearCookie('refreshToken', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.COOKIE_SECURE == 'true',
      path: '/',
    })
    .json(
      new AppResponse(StatusCodes.OK, ReasonPhrases.OK, 'User was logged out successfully', '', {})
    );
}

export async function refreshTokensController(req, res) {
  const newAccessToken = req.accessToken;

  if (!newAccessToken) {
    return res
      .status(StatusCodes.UNAUTHORIZED)
      .json(
        new AppError(
          StatusCodes.UNAUTHORIZED,
          ReasonPhrases.UNAUTHORIZED,
          'New access token was not generated',
          'New access token was not genrated'
        )
      );
  }

  return res
    .status(StatusCodes.OK)
    .json(
      new AppResponse(
        StatusCodes.OK,
        ReasonPhrases.OK,
        'New access token was generated successfully',
        '',
        newAccessToken
      )
    );
}

export async function fetchUserInformationController(req, res) {
  const { userName, email } = req.body || {};

  if (!userName || !email) {
    return res
      .status(StatusCodes.BAD_REQUEST)
      .json(
        new AppError(
          StatusCodes.BAD_REQUEST,
          ReasonPhrases.BAD_REQUEST,
          'Username and email are required to fetch user information',
          'Incoming request missing username or email'
        )
      );
  }

  try {
    const fetchedUserInformation = await fetchUserInformationService(userName, email);

    return res
      .status(StatusCodes.OK)
      .json(
        new AppResponse(
          StatusCodes.OK,
          ReasonPhrases.OK,
          'Fetched the user information successfully',
          '',
          fetchedUserInformation
        )
      );
  } catch (error) {
    const status = error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
    const description =
      status === StatusCodes.NOT_FOUND
        ? 'No user was found for the provided username and email'
        : 'Could not fetch user information. Please try again later.';

    return res
      .status(status)
      .json(
        new AppError(
          status,
          'Something went wrong while fetching user information',
          description,
          error.message
        )
      );
  }
}

export async function updateUserInformationController(req, res) {
  const userId = req.userInfo?.userId;
  const { userName, email, avatarUrl, currentPassword, newPassword } = req.body || {};

  try {
    let resolvedAvatarUrl = avatarUrl;

    if (req.file) {
      const uploadResult = await cloudinary.uploader.upload(req.file.path, {
        resource_type: 'image',
      });
      resolvedAvatarUrl = uploadResult.secure_url;
    }

    const updatedUserInformation = await updateUserInformationService(userId, {
      userName,
      email,
      avatarUrl: resolvedAvatarUrl,
      currentPassword,
      newPassword,
    });

    return res
      .status(StatusCodes.OK)
      .json(
        new AppResponse(
          StatusCodes.OK,
          ReasonPhrases.OK,
          'Updated the user information successfully',
          '',
          updatedUserInformation
        )
      );
  } catch (error) {
    const status = error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
    let description = 'Could not update user information. Please try again later.';

    if (status === StatusCodes.BAD_REQUEST) {
      description = error.message;
    } else if (status === StatusCodes.NOT_FOUND) {
      description = 'No user was found for the authenticated account';
    } else if (status === StatusCodes.CONFLICT) {
      description = 'That username or email is already in use';
    }

    return res
      .status(status)
      .json(
        new AppError(
          status,
          'Something went wrong while updating user information',
          description,
          error.message
        )
      );
  } finally {
    if (req.file) {
      await fs.promises.unlink(req.file.path).catch(() => {});
    }
  }
}
