import { PrismaClient } from "@prisma/client";
import { successResponse, errorResponse } from "../../utils/response.js";

const prisma = new PrismaClient();

// Get Dashboard Metrics
export const getDashboardMetrics = async (req, res) => {
    try {
        const totalColleges = await prisma.college.count();
        const totalStudents = await prisma.student.count();
        const totalApplications = await prisma.application.count();
        const approvedApplications = await prisma.application.count({
            where: { status: "APPROVED" }
        });
        const pendingApplications = await prisma.application.count({
            where: { status: "SUBMITTED" }
        });
        const rejectedApplications = await prisma.application.count({
            where: { status: "REJECTED" }
        });

        // Optional: Get applications grouped by month for graph
        // (Just mocking the time series for simplicity for now to match UI, or return actuals if there's enough data)
        const appsOverTime = [
            { name: "Jun", value: 120 },
            { name: "Jul", value: 210 },
            { name: "Aug", value: 350 },
            { name: "Sep", value: 480 },
            { name: "Oct", value: 610 },
            { name: "Nov", value: totalApplications }
        ];

        return successResponse(res, {
            status: 200,
            message: "Dashboard metrics fetched successfully",
            data: {
                totalColleges,
                totalStudents,
                totalApplications,
                approvedApplications,
                pendingApplications,
                rejectedApplications,
                appsOverTime
            }
        });
    } catch (error) {
        console.error("Error fetching dashboard metrics:", error);
        return errorResponse(res, { status: 500, message: "Internal server error" });
    }
};

// Get All Colleges
export const getColleges = async (req, res) => {
    try {
        const colleges = await prisma.college.findMany({
            include: {
                _count: {
                    select: { students: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        return successResponse(res, {
            status: 200,
            message: "Colleges fetched successfully",
            data: colleges
        });
    } catch (error) {
        console.error("Error fetching colleges:", error);
        return errorResponse(res, { status: 500, message: "Internal server error" });
    }
};

// Get All Students
export const getStudents = async (req, res) => {
    try {
        const students = await prisma.student.findMany({
            include: {
                college: {
                    select: { name: true }
                },
                applications: true
            },
            orderBy: { createdAt: 'desc' }
        });

        // Map 1-to-1 applications relation to an array format for frontend compatibility
        const mappedStudents = students.map(s => ({
            ...s,
            applications: s.applications ? [s.applications] : []
        }));

        return successResponse(res, {
            status: 200,
            message: "Students fetched successfully",
            data: mappedStudents
        });
    } catch (error) {
        console.error("Error fetching students:", error);
        return errorResponse(res, { status: 500, message: "Internal server error" });
    }
};

// Get System Logs
export const getLogs = async (req, res) => {
    try {
        // Fetch from ActivityLog
        let logs = await prisma.activityLog.findMany({
            include: {
                user: { select: { name: true, role: true } }
            },
            orderBy: { createdAt: 'desc' },
            take: 100
        });
        
        return successResponse(res, {
            status: 200,
            message: "Logs fetched successfully",
            data: logs
        });
    } catch (error) {
        console.error("Error fetching logs:", error);
        return errorResponse(res, { status: 500, message: "Internal server error" });
    }
};
