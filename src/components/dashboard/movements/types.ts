export interface Movement {
  id: number;
  type: "payment" | "additional_income" | "expense";
  date: string;
  description: string | null;
  category: string | null;
  payment_method: string | null;
  amount: string;
  reference: string | null;
  student_name: string | null;
}

export function movementLabel(value: string | null): string {
  return value ? value.replaceAll("_", " ").replace(/\b\w/g, character => character.toUpperCase()) : "-";
}
