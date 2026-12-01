import bcrypt from 'bcryptjs';
import { getDb } from '../db/index.js';
import { AppError } from '../middleware/errorHandler.js';
import { signToken } from '../middleware/auth.js';

export async function registerCustomer({ full_name, email, password, phone, address }) {
  const db = getDb();
  const existing = await db.findUserByEmail(email);
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }
  const password_hash = await bcrypt.hash(password, 10);
  const user = await db.createUser({
    full_name,
    email,
    password_hash,
    phone,
    address,
    role: 'customer',
    is_verified: true,
  });
  const token = signToken(user);
  return { user, token };
}

export async function loginUser({ email, password }) {
  const db = getDb();
  const userWithHash = await db.findUserByEmail(email);
  if (!userWithHash) {
    throw new AppError('Invalid email or password.', 401);
  }
  const valid = await bcrypt.compare(password, userWithHash.password_hash);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401);
  }
  const { password_hash: _removed, ...user } = userWithHash;
  const token = signToken(user);
  return { user, token };
}

export async function updateCustomerProfile(userId, patch) {
  const db = getDb();
  const user = await db.findUserById(userId);
  if (!user) throw new AppError('Customer not found.', 404);
  if (!user.is_verified) throw new AppError('Customer account verification required.', 403);
  return db.updateUser(userId, patch);
}
