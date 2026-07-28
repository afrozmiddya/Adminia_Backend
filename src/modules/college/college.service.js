import bcrypt from "bcryptjs";

import {prisma} from "../../config/db.js";

export const registerCollegeService = async (
  data,
) => {

  const {
    universityName,
    collegeName,
    mobile,
    email,
    location,
  } = data;

  // Check existing college email
  const existingUser =
    await prisma.user.findUnique({
      where: { email },
    });

  if (existingUser) {
    throw new Error(
      "College admin email already exists"
    );
  }

  // Hash password
  const hashedPassword =
    await bcrypt.hash(mobile, 10);

  // Transaction
  const result = await prisma.$transaction(
    async (tx) => {

      // Create college
      const college =
        await tx.college.create({
          data: {
            name: collegeName,
            email,
            mobile,
            location,
          },
        });

      // Create college admin user
      const collegeAdmin =
        await tx.user.create({
          data: {
            name: collegeName + " Admin",
            email,
            password: hashedPassword,
            role: "COLLEGE_ADMIN",

            collegeId: college.id,

            canChangePassword: true,
          },
        });

      // Create activity log
      await tx.activityLog.create({
        data: {
          action: "COLLEGE_CREATED",

          entity: "COLLEGE",

          entityId: college.id,

          meta: {
            collegeName,
    
          },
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
    }
  );

  return result;
};