/**
 * The steps an extra cost (variation) moves through, and which moves are allowed.
 *
 *  Client pays:      Draft → Sent to Client → Approved / Rejected → Invoiced → Paid
 *  We absorb it:     Draft → Approved   (nothing to send or invoice; can still be sent if you want the client to see it)
 *
 * Every step can be undone one step back, in case someone taps the wrong button.
 */
export type Step = "DRAFT" | "SENT" | "APPROVED" | "REJECTED" | "INVOICED" | "PAID";

export function nextSteps(status: string, whoPays: string): Step[] {
  const client = whoPays === "CLIENT";
  switch (status) {
    case "DRAFT":
      return client ? ["SENT"] : ["APPROVED", "SENT"];
    case "SENT":
      return ["APPROVED", "REJECTED"];
    case "APPROVED":
      return client ? ["INVOICED"] : [];
    case "INVOICED":
      return ["PAID"];
    default:
      return [];
  }
}

/** The step before, for "Undo last step". */
export function previousStep(status: string, whoPays: string, wasSent: boolean): Step | null {
  switch (status) {
    case "SENT":
      return "DRAFT";
    case "APPROVED":
      return whoPays === "CLIENT" || wasSent ? "SENT" : "DRAFT";
    case "REJECTED":
      return "SENT";
    case "INVOICED":
      return "APPROVED";
    case "PAID":
      return "INVOICED";
    default:
      return null;
  }
}

export function canMove(from: string, to: string, whoPays: string, wasSent: boolean): boolean {
  return nextSteps(from, whoPays).includes(to as Step) || previousStep(from, whoPays, wasSent) === to;
}

/** The steps to draw on the progress bar for this variation. */
export function progressSteps(status: string, whoPays: string): { key: Step; label: string }[] {
  const decision = status === "REJECTED" ? { key: "REJECTED" as Step, label: "Rejected" } : { key: "APPROVED" as Step, label: "Approved" };
  if (whoPays !== "CLIENT") {
    return [{ key: "DRAFT", label: "Draft" }, decision];
  }
  const steps: { key: Step; label: string }[] = [
    { key: "DRAFT", label: "Draft" },
    { key: "SENT", label: "Sent to Client" },
    decision,
  ];
  if (status !== "REJECTED") steps.push({ key: "INVOICED", label: "Invoiced" }, { key: "PAID", label: "Paid" });
  return steps;
}

/** Can the details still be edited? Only before the client has decided. */
export function isEditable(status: string): boolean {
  return status === "DRAFT" || status === "SENT";
}
