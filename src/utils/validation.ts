import { LeaveType, LeaveRequest, User } from "../models/types";

export class Validation {
  static validateLeaveRequest(request: Partial<LeaveRequest>, user?: User): string[] {
    const errors: string[] = [];

    if (!request.leaveType || !Object.values(LeaveType).includes(request.leaveType)) {
      errors.push("Invalid leave type");
    }

    if (!request.startDate || !(request.startDate instanceof Date) || isNaN(request.startDate.getTime())) {
      errors.push("Invalid start date");
    }

    if (!request.endDate || !(request.endDate instanceof Date) || isNaN(request.endDate.getTime())) {
      errors.push("Invalid end date");
    }

    if (request.startDate && request.endDate && request.startDate > request.endDate) {
      errors.push("Start date must be before end date");
    }

    if (!request.reason || request.reason.trim().length < 10) {
      errors.push("Reason must be at least 10 characters");
    }

    return errors;
  }

  static validateLeaveBalance(user: User, leaveType: LeaveType, days: number): string[] {
    const errors: string[] = [];

    if (days <= 0) {
      errors.push("Days must be greater than 0");
    }

    if (user.leaveBalance[leaveType] < days) {
      errors.push(`Insufficient ${leaveType} leave balance`);
    }

    return errors;
  }

  static calculateDays(startDate: Date, endDate: Date): number {
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  }
}