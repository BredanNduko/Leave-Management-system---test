import { LeaveRequest, LeaveType, LeaveStatus, User } from "../models/types";
import { dataStore } from "../models/dataStore";
import { Validation } from "../utils/validation";

type Result = { success: boolean; errors?: string[] };

const isOpen = (status: LeaveStatus) => status === LeaveStatus.PENDING || status === LeaveStatus.APPROVED;

export class LeaveService {
  /** The days are held as soon as someone asks, and given back if the answer is no. */
  createLeaveRequest(userId: string, leaveType: LeaveType, startDate: Date, endDate: Date, reason: string): { success: boolean; request?: LeaveRequest; errors?: string[] } {
    const user = dataStore.getUserById(userId);
    if (!user) {
      return { success: false, errors: ["User not found"] };
    }

    const validationErrors = Validation.validateLeaveRequest({ leaveType, startDate, endDate, reason });
    if (validationErrors.length > 0) {
      return { success: false, errors: validationErrors };
    }

    const overlaps = dataStore
      .getUserLeaveRequests(userId)
      .some((r) => isOpen(r.status) && r.startDate <= endDate && r.endDate >= startDate);
    if (overlaps) {
      return { success: false, errors: ["These days overlap with another request"] };
    }

    const days = Validation.calculateDays(startDate, endDate);
    const balanceErrors = Validation.validateLeaveBalance(user, leaveType, days);
    if (balanceErrors.length > 0) {
      return { success: false, errors: balanceErrors };
    }

    const request: LeaveRequest = {
      id: dataStore.nextRequestId(),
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

  approveRequest(requestId: string, managerId: string, comments?: string): Result {
    return this.decide(requestId, managerId, LeaveStatus.APPROVED, comments);
  }

  rejectRequest(requestId: string, managerId: string, comments?: string): Result {
    return this.decide(requestId, managerId, LeaveStatus.REJECTED, comments);
  }

  private decide(requestId: string, managerId: string, status: LeaveStatus, comments?: string): Result {
    const manager = dataStore.getUserById(managerId);
    if (!manager || manager.role === "employee") {
      return { success: false, errors: ["Only a manager or an admin can decide a request"] };
    }
    const request = dataStore.getLeaveRequestById(requestId);
    if (!request) {
      return { success: false, errors: ["Request not found"] };
    }
    if (request.status !== LeaveStatus.PENDING) {
      return { success: false, errors: ["Request is not pending"] };
    }
    if (request.userId === managerId) {
      return { success: false, errors: ["Someone else has to decide your own request"] };
    }
    if (status === LeaveStatus.REJECTED) {
      dataStore.returnLeave(request);
    }
    dataStore.updateLeaveRequest(requestId, { status, managerId, managerName: manager.name, comments });
    return { success: true };
  }

  cancelRequest(requestId: string, userId: string): Result {
    const request = dataStore.getLeaveRequestById(requestId);
    if (!request) {
      return { success: false, errors: ["Request not found"] };
    }
    if (request.userId !== userId) {
      return { success: false, errors: ["You can only cancel your own request"] };
    }
    if (!isOpen(request.status)) {
      return { success: false, errors: [`Request is already ${request.status}`] };
    }
    dataStore.returnLeave(request);
    dataStore.updateLeaveRequest(requestId, { status: LeaveStatus.CANCELLED });
    return { success: true };
  }
}
