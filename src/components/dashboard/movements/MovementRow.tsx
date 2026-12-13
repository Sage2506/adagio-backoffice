import { memo } from "react";
import { formatCurrencyValue, formatPrettyDateShort } from "../../../utils/numbers";
import { movementLabel, type Movement } from "./types";

function MovementRow({ movement }: { movement: Movement }) {
  const amount = Number(movement.amount)

  return (
    <tr className="border-b border-outline-variant hover:bg-surface-container-low transition-colors">
      <td className="py-4 px-6 text-on-surface-variant whitespace-nowrap">{formatPrettyDateShort(movement.date)}</td>
      <td className="py-4 px-6 text-on-surface capitalize">{movementLabel(movement.type)}</td>
      {movement.student_name
        ? <td className="py-4 px-6 text-on-surface capitalize"> {movement.student_name} </td>
        : <td className="py-4 px-6 text-on-surface capitalize">{movement.description}</td>
      }
      <td className="py-4 px-6 text-on-surface-variant capitalize">{movementLabel(movement.category || 'Mensualidad')}</td>
      <td className="py-4 px-6 text-on-surface-variant capitalize">{movementLabel(movement.payment_method)}</td>
      <td className={`py-4 px-6 text-right font-bold text-on-surface whitespace-nowrap ${movement.type === "expense" ? "text-red-700":"text-green-500" }`}>{formatCurrencyValue(amount)}</td>
    </tr>
  );
}

export default memo(MovementRow);
