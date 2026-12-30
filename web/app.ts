import { LeaveController } from "../src/controllers/leaveController";
import { dataStore } from "../src/models/dataStore";
import { LeaveStatus, LeaveType, type LeaveRequest } from "../src/models/types";

// The page uses the same controller and rules as the terminal program.
const leave = new LeaveController();
const $ = <T extends HTMLElement>(selector: string) => document.querySelector(selector) as T;
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, properties: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]) => {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
};
const sentence = (text: string) => text[0]!.toUpperCase() + text.slice(1);
const day = (date: Date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const inDays = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

let me = "3";
const STATUS: Record<LeaveStatus, string> = { pending: "Waiting", approved: "Approved", rejected: "Rejected", cancelled: "Cancelled" };

function say(result: { success: boolean; errors?: string[] }, done: string) {
  const note = $(".note");
  note.hidden = false;
  note.className = `note ${result.success ? "good" : "problem"}`;
  note.textContent = result.success ? done : `${result.errors!.join(". ")}.`;
  draw();
}

function card(request: LeaveRequest, canDecide: boolean) {
  const actions = make("div", { className: "row" });
  if (canDecide && request.status === LeaveStatus.PENDING && request.userId !== me) {
    actions.append(
      make("button", { textContent: "Approve", onclick: () => say(leave.approve(request.id, me), `${request.userName}’s leave is approved.`) }),
      make("button", { className: "quiet", textContent: "Reject", onclick: () => say(leave.reject(request.id, me), `${request.userName}’s leave is rejected and the days are back in their balance.`) }),
    );
  }
  if (request.userId === me && (request.status === LeaveStatus.PENDING || request.status === LeaveStatus.APPROVED)) {
    actions.append(make("button", { className: "quiet", textContent: "Cancel request", onclick: () => say(leave.cancel(request.id, me), "Cancelled. The days are back in your balance.") }));
  }
  const dates = request.days === 1 ? day(request.startDate) : `${day(request.startDate)} to ${day(request.endDate)}`;
  const item = make("li", {},
    make("header", {}, make("strong", { textContent: request.userId === me ? "You" : request.userName }), make("span", { className: `status ${request.status}`, textContent: STATUS[request.status] })),
    make("p", { textContent: `${sentence(request.leaveType)} leave, ${dates} (${request.days} ${request.days === 1 ? "day" : "days"})` }),
    make("p", { className: "reason", textContent: request.reason }));
  if (request.managerName) item.append(make("p", { className: "reason", textContent: `Decided by ${request.managerName}` }));
  if (actions.children.length) item.append(actions);
  return item;
}

function draw() {
  const user = dataStore.getUserById(me)!;
  const canDecide = user.role !== "employee";
  document.querySelectorAll<HTMLButtonElement>(".people button").forEach((button) => button.setAttribute("aria-pressed", String(button.value === me)));
  $(".balance").replaceChildren(...Object.entries(user.leaveBalance).filter(([, days]) => days > 0).map(([type, days]) => make("div", {}, make("dt", { textContent: sentence(type) }), make("dd", { textContent: String(days) }))));
  $(".list-title").textContent = canDecide ? "Everyone’s requests" : "Your requests";
  const requests = leave.getRequests(me, canDecide).reverse();
  $("ul").replaceChildren(...(requests.length ? requests.map((request) => card(request, canDecide)) : [make("li", { textContent: "Nothing here yet." })]));
}

for (const user of dataStore.getUsers().reverse()) {
  $(".people").append(make("button", { className: "quiet", value: user.id, textContent: `${user.name}, ${user.role}`, onclick: () => { me = user.id; $(".note").hidden = true; draw(); } }));
}
const type = $<HTMLSelectElement>("select");
type.append(...Object.values(LeaveType).map((value) => new Option(sentence(value), value)));
$<HTMLInputElement>("[name=start]").value = inDays(14);
$<HTMLInputElement>("[name=end]").value = inDays(18);
$<HTMLFormElement>("form").onsubmit = (event) => {
  event.preventDefault();
  const form = new FormData(event.target as HTMLFormElement);
  const result = leave.createRequest(me, form.get("type") as LeaveType, new Date(String(form.get("start"))), new Date(String(form.get("end"))), String(form.get("reason")));
  if (result.success) $<HTMLTextAreaElement>("textarea").value = "";
  say(result, "Request sent. The days are held until someone decides.");
};

leave.createRequest("3", LeaveType.SICK, new Date(inDays(-6)), new Date(inDays(-5)), "Flu, back at work on Thursday");
leave.approve("1", "2");
leave.createRequest("3", LeaveType.ANNUAL, new Date(inDays(30)), new Date(inDays(32)), "My sister's wedding in Kakamega");
draw();
