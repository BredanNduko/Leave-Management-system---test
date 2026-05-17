import { User, LeaveRequest, LeaveType, LeaveStatus } from "./types";

class DataStore {
  private users: Map<string, User> = new Map();
  private leaveRequests: Map<string, LeaveRequest> = new Map();

  constructor() {
    this.initializeDefaultData();
  }

  private initializeDefaultData() {
    const admin: User = {
      id: "1",
      name: "Admin User",
      email: "admin@example.com",
      role: "admin",
      department: "IT",
      leaveBalance: {
        [LeaveType.ANNUAL]: 20,
        [LeaveType.SICK]: 10,
        [LeaveType.PERSONAL]: 5,
        [LeaveType.MATERNITY]: 0,
        [LeaveType.PATERNITY]: 0,
        [LeaveType.EMERGENCY]: 3
      }
    };
    this.users.set(admin.id, admin);
  }

  getUsers(): User[] {
    return Array.from(this.users.values());
  }

  getUserById(id: string): User | undefined {
    return this.users.get(id);
  }

  addUser(user: User): void {
    this.users.set(user.id, user);
  }

  updateLeaveBalance(userId: string, leaveType: LeaveType, days: number): boolean {
    const user = this.users.get(userId);
    if (!user) return false;
    
    user.leaveBalance[leaveType] = Math.max(0, user.leaveBalance[leaveType] - days);
    this.users.set(userId, user);
    return true;
  }

  getLeaveRequests(): LeaveRequest[] {
    return Array.from(this.leaveRequests.values());
  }

  getLeaveRequestById(id: string): LeaveRequest | undefined {
    return this.leaveRequests.get(id);
  }

  getUserLeaveRequests(userId: string): LeaveRequest[] {
    return this.getLeaveRequests().filter(req => req.userId === userId);
  }

  addLeaveRequest(request: LeaveRequest): void {
    this.leaveRequests.set(request.id, request);
  }

  updateLeaveRequest(id: string, updates: Partial<LeaveRequest>): boolean {
    const request = this.leaveRequests.get(id);
    if (!request) return false;
    
    const updated = { ...request, ...updates, updatedAt: new Date() };
    this.leaveRequests.set(id, updated);
    return true;
  }

  deleteLeaveRequest(id: string): boolean {
    return this.leaveRequests.delete(id);
  }
}

export const dataStore = new DataStore();