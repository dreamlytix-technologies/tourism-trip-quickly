/** Payment and cancellation terms as published per tour on the old site. Wording tidied, numbers unchanged. */
export type TermsKey = "standard" | "half" | "half-30";
type Terms = { payment: { when: string; pay: string }[]; paymentNote?: string; children?: { age: string; pay: string }[]; cancel: { when: string; fee: string }[]; cancelNote?: string };

const half = {
  payment: [{ when: "When you book", pay: "50%" }, { when: "On the tour", pay: "50%" }],
  children: [{ age: "4 to 6 years", pay: "50% of the full price" }, { age: "6 to 9 years", pay: "75% of the full price" }],
  cancelNote: "Fees are per person, on the total tour price. If you ask for a cash refund, the cancellation fee doubles.",
};
export const TERMS: Record<TermsKey, Terms> = {
  standard: {
    payment: [{ when: "When you book", pay: "25%" }, { when: "60 days before", pay: "25%" }, { when: "30 days before", pay: "25%" }, { when: "7 days before", pay: "25%" }],
    paymentNote: "Flight and AC train tickets cost extra and are paid when you book.",
    cancel: [{ when: "More than 30 days before", fee: "0%" }, { when: "16 to 30 days before", fee: "25%" }, { when: "8 to 15 days before", fee: "50%" }, { when: "4 to 7 days before", fee: "75%" }, { when: "3 days before or later", fee: "100%" }],
    cancelNote: "Train and flight cancellation charges apply as well.",
  },
  half: { ...half, cancel: [{ when: "15 days before", fee: "20%" }, { when: "7 days before", fee: "30%" }, { when: "Under 7 days", fee: "No refund" }] },
  "half-30": { ...half, cancel: [{ when: "30 days before", fee: "10%" }, { when: "15 days before", fee: "20%" }, { when: "7 days before", fee: "30%" }, { when: "Under 7 days", fee: "No refund" }] },
};
