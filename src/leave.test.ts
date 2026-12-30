import assert from "node:assert/strict";
import { test } from "node:test";
import { dataStore } from "./models/dataStore";
import { LeaveType } from "./models/types";
import { LeaveService } from "./services/leaveService";

const service = new LeaveService();
const [MANAGER, EMPLOYEE] = ["2", "3"];
const left = () => dataStore.getUserById(EMPLOYEE)!.leaveBalance[LeaveType.ANNUAL];
const ask = (from: string, to: string, reason = "Visiting family upcountry") =>
  service.createLeaveRequest(EMPLOYEE, LeaveType.ANNUAL, new Date(from), new Date(to), reason);

test("days are held when asked for and returned when rejected", () => {
  const before = left();
  const { request } = ask("2027-01-04", "2027-01-08");
  assert.equal(request!.days, 5);
  assert.equal(left(), before - 5);
  assert.ok(service.rejectRequest(request!.id, MANAGER, "Stocktaking week").success);
  assert.equal(left(), before);
  assert.equal(service.rejectRequest(request!.id, MANAGER).success, false, "can't be decided twice");
  assert.equal(left(), before);
});

test("cancelling gives the days back once", () => {
  const before = left();
  const { request } = ask("2027-02-01", "2027-02-02");
  assert.equal(service.cancelRequest(request!.id, MANAGER).success, false, "not theirs");
  assert.ok(service.cancelRequest(request!.id, EMPLOYEE).success);
  assert.equal(service.cancelRequest(request!.id, EMPLOYEE).success, false);
  assert.equal(left(), before);
});

test("only a manager decides, and never their own request", () => {
  const { request } = ask("2027-03-01", "2027-03-01");
  assert.equal(service.approveRequest(request!.id, EMPLOYEE).success, false);
  assert.ok(service.approveRequest(request!.id, MANAGER).success);
  const own = service.createLeaveRequest(MANAGER, LeaveType.SICK, new Date("2027-03-01"), new Date("2027-03-01"), "Dentist in the morning");
  assert.equal(service.approveRequest(own.request!.id, MANAGER).success, false);
});

test("bad requests are explained and change nothing", () => {
  const before = left();
  assert.match(ask("2027-05-10", "2027-05-01").errors![0]!, /before end date/);
  assert.match(ask("nonsense", "2027-05-01").errors![0]!, /Invalid start date/);
  assert.match(ask("2027-05-01", "2027-05-02", "short").errors![0]!, /10 characters/);
  assert.match(ask("2027-05-01", "2027-06-30").errors![0]!, /Insufficient/);
  assert.match(ask("2027-03-01", "2027-03-02").errors![0]!, /overlap/);
  assert.equal(left(), before);
});
