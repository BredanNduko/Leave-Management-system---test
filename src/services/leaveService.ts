import { LeaveRequest, LeaveType, LeaveStatus, User } from "../models/types";
import { dataStore } from "../models/dataStore";
import { Validation } from "../utils/validation";

export class LeaveService {
  createLeaveRequest(userId: string, leaveType: LeaveType, startDate: Date, endDate: Date, reason: string): { success: boolean; request?: LeaveRequest; errors?: string[] } {
    const user = dataStore.getUserById(userId);
    if (!user) {
      return { success: false, errors: ["User not found"] };
    }

    const days = Validation.calculateDays(startDate, endDate);
    const balanceErrors = Validation.validateLeaveBalance(user, leaveType, days);
    if (balanceErrors.length > 0) {
      return { success: false, errors: balanceErrors };
    }

    const validationErrors = Validation.validateLeaveRequest({ leaveType, startDate, endDate, reason });
    if (validationErrors.length > 0) {
      return { success: false, errors: validationErrors };
    }

    const request: LeaveRequest = {
      id: Date.now().toString(),
      userId,
      userName: user.name,
      leaveType,
      startDate,
      endDate,
      days,
      reason,
      status: LeaveStatus.PENDING,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    dataStore.addLeaveRequest(request);
    dataStore.updateLeaveBalance(userId, leaveType, days);

    return { success: true, request };
  }

  getRequests(userId: string, isAdmin: boolean): LeaveRequest[] {
    if (isAdmin) {
      return dataStore.getLeaveRequests();
    }
    return dataStore.getUserLeaveRequests(userId);
  }

  approveRequest(requestId: string, managerId: string, comments?: string): { success: boolean; errors?: string[] } {
    const request = dataStore.getLeaveRequestById(requestId);
    if (!request) {
      return { success: false, errors: ["Request not found"] };
    }

    if (request.status !== LeaveStatus.PENDING) {
      return { success: false, errors: ["Request is not pending"] };
    }

    dataStore.updateLeaveRequest(requestId, {
      status: LeaveStatus.APPROVED,
      managerId,
      comments
    });

    return { success: true };
  }

  rejectRequest(requestId: string, managerId: string, comments?: string): { success: boolean; errors?: string[] } {
    const request = dataStore.getLeaveRequestById(requestId);
    if (!request) {
      return { success: false, errors: ["Request not found"] };
    }

    dataStore.updateLeaveRequest(requestId, {
      status: LeaveStatus.REJECTED,
      managerId,
      comments
    });

    if (request.status === LeaveStatus.APPROVED) {
      const user = dataStore.getUserById(request.userId);
      if (user) {
        user.leaveBalance[request.leaveType] += request.days;
      }
    }

    return { success: true };
  }

  cancelRequest(requestId: string, userId: string): { success: boolean; errors?: string[] } {
    const request = dataStore.getLeaveRequestById(requestId);
    if (!request) {
      return { success: false, errors: ["Request not found"] };
    }

    if (request.userId !== userId) {
      return { success: false, errors: ["Unauthorized"] };
    }

    if (request.status === LeaveStatus.APPROVED) {
      const user = dataStore.getUserById(userId);
      if (user) {
        user.leaveBalance[request.leaveType] += request.days;
      }
    }

    dataStore.updateLeaveRequest(requestId, { status: LeaveStatus.CANCELLED });
    return { success: true };
  }
}