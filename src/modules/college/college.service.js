import bcrypt from "bcryptjs";
import {prisma} from "../../config/db.js";

export const registerCollegeService = async (data) => {
  const { universityName, collegeName, mobile, email, location, password } = data;

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error("College admin email already exists");
  }

  const hashedPassword = await bcrypt.hash(password || mobile, 10);

  const result = await prisma.$transaction(async (tx) => {
    const college = await tx.college.create({
      data: { name: collegeName, email, mobile, location },
    });

    const collegeAdmin = await tx.user.create({
      data: {
        name: collegeName + " Admin",
        email,
        password: hashedPassword,
        role: "COLLEGE_ADMIN",
        collegeId: college.id,
        canChangePassword: true,
      },
    });

    await tx.activityLog.create({
      data: {
        action: "COLLEGE_CREATED",
        entity: "COLLEGE",
        entityId: college.id,
        meta: { collegeName },
      },
    });

    return {
      college,
      collegeAdmin: {
        id: collegeAdmin.id,
        name: collegeAdmin.name,
        email: collegeAdmin.email,
        role: collegeAdmin.role,
        collegeId: collegeAdmin.collegeId,
        isActive: collegeAdmin.isActive,
        createdAt: collegeAdmin.createdAt,
      },
    };
  });

  return result;
};

export const updateCollegeService = async (collegeId, data) => {
  const { collegeName, mobile, email, location, password } = data;

  const result = await prisma.$transaction(async (tx) => {
    const college = await tx.college.update({
      where: { id: collegeId },
      data: { name: collegeName, email, mobile, location },
    });

    const adminData = {
      name: collegeName + ' Admin',
      email,
    };

    if (password) {
      adminData.password = await bcrypt.hash(password, 10);
    }

    await tx.user.updateMany({
      where: { collegeId, role: 'COLLEGE_ADMIN' },
      data: adminData,
    });

    await tx.activityLog.create({
      data: {
        action: 'COLLEGE_UPDATED',
        entity: 'COLLEGE',
        entityId: college.id,
        meta: { collegeName },
      },
    });

    return college;
  });

  return result;
};
