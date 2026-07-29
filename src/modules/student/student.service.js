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
  const whereClause = collegeId ? { collegeId: collegeId } : {};
  const students = await prisma.student.findMany({
    where: whereClause,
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
      },
      applications: {
        orderBy: { createdAt: 'desc' },
        take: 1
      }
    },
    orderBy: {
      createdAt: 'desc',
    }
  });

  return students.map(s => {
    const app = s.applications && s.applications.length > 0 ? s.applications[0] : null;
    const p1 = app?.formData?.phase1 || {};
    const personal = p1.personalInformation || {};
    const admission = p1.admissionDetails || {};
    const guardian = p1.guardianDetails || {};
    const contact = p1.contactDetails || {};
    const education = p1.educationalBackground || {};

    return {
      id: s.id,
      name: s.fullName,
      mobile: s.mobile,
      email: s.user?.email || s.email || '',
      course: s.course || admission.course || 'N/A',
      college: s.college?.name || 'N/A',
      category: personal.category || 'General', 
      dob: personal.dob || 'N/A',
      sex: personal.sex || 'N/A',
      fatherName: personal.fatherName || s.guardianName || 'N/A',
      motherName: personal.motherName || 'N/A',
      bloodGroup: personal.bloodGroup || 'N/A',
      religion: personal.religion || 'N/A',
      rank: admission.rank || 'N/A',
      session: s.year || '2025-26',
      admissionType: admission.admissionType || 'N/A',
      aadhaar: personal.aadhaarNo || 'N/A',
      abcId: personal.abcId || 'N/A',
      district: contact.district || 'N/A',
      guardian: {
        name: guardian.name || s.guardianName || 'N/A',
        relation: guardian.relation || 'N/A',
        contact: guardian.contact || 'N/A'
      },
      contact: {
        address: contact.address || 'N/A',
        altMobile: contact.altMobile || 'N/A',
        state: contact.state || 'N/A',
        pin: contact.pin || 'N/A',
        domicile: contact.domicile || 'N/A'
      },
      education: {
        examType: education.examType || 'N/A',
        board: education.board || 'N/A',
        year: education.passingYear || 'N/A',
        marks: education.marksObtained || 'N/A',
        cgpa: education.dgpaCgpa || 'N/A',
        division: education.classDivision || 'N/A'
      }
    };
  });
};