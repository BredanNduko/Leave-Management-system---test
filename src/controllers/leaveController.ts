import { LeaveService } from "../services/leaveService";
import { LeaveType } from "../models/types";

export class LeaveController {
  constructor(private leaveService = new LeaveService()) {}

  createRequest(userId: string, leaveType: LeaveType, startDate: Date, endDate: Date, reason: string) {
    return this.leaveService.createLeaveRequest(userId, leaveType, startDate, endDate, reason);
  }

  getRequests(userId: string, isAdmin: boolean) {
    return this.leaveService.getRequests(userId, isAdmin);
  }

  approve(requestId: string, managerId: string, comments?: string) {
    return this.leaveService.approveRequest(requestId, managerId, comments);
  }

  reject(requestId: string, managerId: string, comments?: string) {
    return this.leaveService.rejectRequest(requestId, managerId, comments);
  }

  cancel(requestId: string, userId: string) {
    return this.leaveService.cancelRequest(requestId, userId);
  }
}