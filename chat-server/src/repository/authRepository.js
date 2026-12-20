import { StatusCodes } from 'http-status-codes';
import { User } from '../schemas/Auth/AuthSchemas.js';
import { comparePassword, hashPassword } from '../utils/authUtilities.js';

export async function registerUser(userName, email, password, avatarUrl) {
  try {
    const hashedPassword = await hashPassword(password);
    const createUser = await User.create({
      userName,
      email,
      password: hashedPassword,
      avatarUrl,
      isUserActive: false,
    });
    delete createUser.dataValues.password; // actually removes it from the serialized JSON
    return createUser;
  } catch (error) {
    // Handle known Sequelize cases distinctly (e.g. duplicate user/email)
    if (error.name === 'SequelizeUniqueConstraintError') {
      const err = new Error('A user with that username or email already exists');
      err.statusCode = StatusCodes.CONFLICT;
      throw err;
    }
    error.statusCode = StatusCodes.INTERNAL_SERVER_ERROR;
    throw error;
  }
}

export async function loginUser(email, password) {
  const findUser = await User.findOne({ where: { email: email } });
  if (!findUser) {
    const err = new Error('Invalid email or password');
    err.statusCode = StatusCodes.UNAUTHORIZED; // deliberately not NOT_FOUND — see note below
    throw err;
  }

  if ((await comparePassword(password, findUser.password)) == false) {
    const err = new Error('Invalid email or password');
    err.statusCode = StatusCodes.UNAUTHORIZED;
    throw err;
  }
  delete findUser.dataValues.password;
  return findUser;
}

export async function getUserInformation(userName, email) {
  const userInfo = await User.findOne({ where: { userName: userName, email: email } });

  if (!userInfo) {
    const err = new Error('Invalid username or email');
    err.statusCode = StatusCodes.NOT_FOUND;
    throw err;
  }

  delete userInfo.dataValues.password;
  return userInfo.dataValues;
}

export async function getUserPasswordById(userId) {
  const user = await User.findByPk(userId, { attributes: ['id', 'password'] });

  if (!user) {
    const err = new Error('User not found');
    err.statusCode = StatusCodes.NOT_FOUND;
    throw err;
  }

  return user.password;
}

export async function getUserById(userId) {
  const user = await User.findByPk(userId, {
    attributes: ['id', 'userName', 'email', 'avatarUrl'],
  });

  if (!user) {
    const err = new Error('User not found');
    err.statusCode = StatusCodes.NOT_FOUND;
    throw err;
  }

  return user;
}

export async function updateUserInformation(userId, updates) {
  try {
    const user = await User.findByPk(userId);

    if (!user) {
      const err = new Error('User not found');
      err.statusCode = StatusCodes.NOT_FOUND;
      throw err;
    }

    await user.update(updates);
    delete user.dataValues.password;
    return user.dataValues;
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      const err = new Error('A user with that username or email already exists');
      err.statusCode = StatusCodes.CONFLICT;
      throw err;
    }

    error.statusCode = error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
    throw error;
  }
}
