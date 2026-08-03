import bcrypt from "bcryptjs";
import { prisma } from "../../config/db.js";
import { generateToken } from "../../utils/jwt.js";

export const loginSuperAdminService = async (email, password) => {
  if (email !== process.env.SUPER_ADMIN_EMAIL) {
    throw { status: 401, message: "Invalid credentials" };
  }

  const isMatch = await bcrypt.compare(
    password,
    process.env.SUPER_ADMIN_PASSWORD_HASH
  );

  if (!isMatch) {
    throw { status: 401, message: "Invalid credentials" };
  }

  const token = generateToken({
    id: "SUPER_ADMIN",
    role: "SUPER_ADMIN",
  });

  return { 
    token,
    user: {
      id: "SUPER_ADMIN",
      name: "Super Admin",
      email: process.env.SUPER_ADMIN_EMAIL,
      role: "SUPER_ADMIN"
    }
  };
};

export const loginCollegeAdminService = async (email, password) => {
  const user = await prisma.user.findUnique({ 
    where: { email },
    include: { college: true }
  });

  if (!user) {
    throw { status: 401, message: "Invalid credentials" };
  }

  if (user.role !== "COLLEGE_ADMIN") {
    throw { status: 403, message: "Access denied" };
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    throw { status: 401, message: "Invalid credentials" };
  }

  const token = generateToken({
    id: user.id,
    role: user.role,
    collegeId: user.collegeId,
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      collegeId: user.collegeId,
      college: user.college,
    },
  };
};

export const loginStudentService = async (email, password) => {
  const user = await prisma.user.findUnique({
    where: { email },
    include: { student: true, college: true },
  });

  if (!user) {
    throw { status: 401, message: "Invalid credentials" };
  }

  if (user.role !== "STUDENT") {
    throw { status: 403, message: "Access denied" };
  }

  if (!user.isActive) {
    throw { status: 403, message: "Account disabled" };
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    throw { status: 401, message: "Invalid credentials" };
  }

  const token = generateToken({
    id: user.id,
    role: user.role,
    collegeId: user.collegeId,
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      collegeId: user.collegeId,
      college: user.college,
      student: user.student,
    },
  };
};

export const changePasswordService = async (userId, currentPassword, newPassword) => {
  if (userId === "SUPER_ADMIN") {
    // Currently, SUPER_ADMIN password is tied to env var, so we shouldn't allow changing it here easily
    // or we'd need to update the .env file. Throw an error for now.
    throw { status: 400, message: "Super Admin password cannot be changed from the dashboard." };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw { status: 404, message: "User not found" };
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  
  if (!isMatch) {
    throw { status: 400, message: "Incorrect current password" };
  }

  const hashedNewPassword = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedNewPassword },
  });

  return { success: true, message: "Password updated successfully" };
};
