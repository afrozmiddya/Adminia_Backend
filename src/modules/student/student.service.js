import bcrypt from "bcryptjs";

import { prisma } from "../../config/db.js";

export const createStudentService =
  async (data, currentUser) => {

    const {
      fullName,
      guardianName,
      mobile,
      email,
      course,
      year,
    } = data;

    // Check existing email
    const existingUser =
      await prisma.user.findUnique({
        where: { email },
      });

    if (existingUser) {
      throw new Error(
        "Student email already exists"
      );
    }

    // Hash password
    const hashedPassword =
      await bcrypt.hash(mobile, 10);

    // Transaction
    const result =
      await prisma.$transaction(
        async (tx) => {

          // Create user
          const user =
            await tx.user.create({
              data: {
                name: fullName,

                email,

                password:
                  hashedPassword,

                role: "STUDENT",

                collegeId:
                  currentUser.collegeId,

                createdBy:
                  currentUser.id,

                canChangePassword:
                  false,
              },
            });

          // Create student
          const student =
            await tx.student.create({
              data: {
                fullName,

                guardianName,

                mobile,

                course,

                year,

                collegeId:
                  currentUser.collegeId,

                userId: user.id,
              },
            });

          // Activity log
          await tx.activityLog.create({
            data: {
              action:
                "STUDENT_CREATED",

              entity:
                "STUDENT",

              entityId:
                student.id,

              userId:
                currentUser.id,

              meta: {
                studentName:
                  fullName,
              },
            },
          });

          return {
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role,
            },

            student,
          };
        }
      );

    return result;
  };

export const getStudentsService = async (collegeId) => {
  const students = await prisma.student.findMany({
    where: {
      collegeId: collegeId,
    },
    include: {
      user: {
        select: {
          email: true,
        },
      },
      college: {
        select: {
          name: true,
        }
      }
    },
    orderBy: {
      createdAt: 'desc',
    }
  });

  return students.map(s => ({
    id: s.id,
    name: s.fullName,
    mobile: s.mobile,
    email: s.user?.email || s.email || '',
    course: s.course || 'N/A',
    college: s.college?.name || 'N/A',
    category: 'General', 
    dob: 'N/A',
    sex: 'N/A',
    fatherName: s.guardianName || 'N/A',
    rank: 'N/A',
    session: s.year || '2025-26'
  }));
};