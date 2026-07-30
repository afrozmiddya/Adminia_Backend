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
    const p2 = app?.formData?.phase2 || {};
    
    const personal = p1.personalInformation || {};
    const p2Personal = p2.personalInformation || {};
    const admission = p1.admissionDetails || {};
    const identity = p1.identityCitizenship || {};
    const guardian = p2.guardianDetails || {};
    const contact = p2.contactDetails || {};
    const education = p2.educationalDetails || {};

    return {
      id: s.id,
      name: s.fullName,
      mobile: s.mobile,
      email: s.user?.email || s.email || '',
      course: s.course || admission.course || 'N/A',
      college: s.college?.name || 'N/A',
      category: admission.admissionCategory || 'General', 
      dob: personal.dob || 'N/A',
      sex: personal.sex || 'N/A',
      fatherName: personal.fatherName || s.guardianName || 'N/A',
      motherName: personal.motherName || 'N/A',
      bloodGroup: p2Personal.bloodGroup || 'N/A',
      religion: p2Personal.religion || 'N/A',
      rank: admission.entranceRank || 'N/A',
      session: s.year || '2025-26',
      admissionType: admission.admissionType || 'N/A',
      aadhaar: identity.aadhaarNumber || 'N/A',
      abcId: identity.abcId || 'N/A',
      district: contact.district || 'N/A',
      guardian: {
        name: guardian.guardianName || s.guardianName || 'N/A',
        relation: guardian.relationWithStudent || 'N/A',
        contact: guardian.contactNo || 'N/A'
      },
      contact: {
        address: contact.studentAddress || 'N/A',
        altMobile: contact.alternateMobile || 'N/A',
        state: contact.state || 'N/A',
        pin: contact.pinCode || 'N/A',
        domicile: contact.domicileType || 'N/A'
      },
      education: {
        examType: education.examinationType || 'N/A',
        board: education.boardCouncil || 'N/A',
        year: education.passingYear || 'N/A',
        marks: education.marksObtained || 'N/A',
        cgpa: education.division || 'N/A',
        division: education.division || 'N/A'
      }
    };
  });
};