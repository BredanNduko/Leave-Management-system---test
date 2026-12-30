import { LeaveController } from "../controllers/leaveController";
import { LeaveType } from "../models/types";
import { dataStore } from "../models/dataStore";
import * as readline from "readline";

export class CLI {
  private controller = new LeaveController();

  async start() {
    console.log("=== Leave Management System ===");
    await this.mainMenu();
  }

  private async mainMenu(): Promise<void> {
    console.log("\n1. Create Leave Request");
    console.log("2. View Leave Requests");
    console.log("3. Approve/Reject Request");
    console.log("4. Cancel Request");
    console.log("5. View Users");
    console.log("6. Exit");

    const choice = await this.ask("Select option: ");
    await this.handleChoice(choice);
  }

  private async handleChoice(choice: string) {
    switch (choice) {
      case "1":
        await this.createRequest();
        break;
      case "2":
        await this.viewRequests();
        break;
      case "3":
        await this.processRequest();
        break;
      case "4":
        await this.cancelRequest();
        break;
      case "5":
        await this.viewUsers();
        break;
      case "6":
        process.exit(0);
        break;
      default:
        console.log("Invalid option");
    }
    await this.mainMenu();
  }

  private async createRequest() {
    const userId = await this.ask("User ID: ");
    console.log("Leave Types:", Object.values(LeaveType).join(", "));
    const leaveType = (await this.ask("Leave Type: ")).toLowerCase() as LeaveType;
    const startDate = new Date(await this.ask("Start Date (YYYY-MM-DD): "));
    const endDate = new Date(await this.ask("End Date (YYYY-MM-DD): "));
    const reason = await this.ask("Reason: ");

    const result = this.controller.createRequest(userId, leaveType, startDate, endDate, reason);
    console.log(result.success ? "Request created!" : `Error: ${result.errors?.join(", ")}`);
  }

  private async viewRequests() {
    const isAdmin = (await this.ask("Is admin? (y/n): ")).toLowerCase() === "y";
    const userId = !isAdmin ? await this.ask("User ID: ") : "";
    const requests = this.controller.getRequests(userId, isAdmin);
    console.table(requests);
  }

  private async processRequest() {
    const requestId = await this.ask("Request ID: ");
    const managerId = await this.ask("Manager ID: ");
    const action = (await this.ask("Approve or Reject (a/r): ")).toLowerCase();
    const comments = await this.ask("Comments: ");

    const result = action === "a" 
      ? this.controller.approve(requestId, managerId, comments)
      : this.controller.reject(requestId, managerId, comments);
    console.log(result.success ? "Request processed!" : `Error: ${result.errors?.join(", ")}`);
  }

  private async cancelRequest() {
    const requestId = await this.ask("Request ID: ");
    const userId = await this.ask("User ID: ");
    const result = this.controller.cancel(requestId, userId);
    console.log(result.success ? "Request cancelled!" : `Error: ${result.errors?.join(", ")}`);
  }

  private async viewUsers() {
    const users = dataStore.getUsers();
    console.table(users);
  }

  private ask(question: string): Promise<string> {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    return new Promise(resolve => rl.question(question, ans => { rl.close(); resolve(ans); }));
  }
}
