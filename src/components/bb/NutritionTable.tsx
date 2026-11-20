import { NUTRIENTS, getNutrient, type Basis } from "@/lib/nutrition";
import type { Product } from "@/lib/off";
import { Missing } from "./Shell";

export function NutritionTable({ product, basis }: { product: Product; basis: Basis }) {
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Nutrition values</caption>
      <tbody>
        {NUTRIENTS.map((d) => {
          const v = getNutrient(product.nutriments, product.serving_quantity, d, basis);
          return (
            <tr key={d.key} className="border-b border-dashed border-border">
              <th scope="row" className="py-3 text-left font-medium">{d.label}</th>
              <td className="py-3 text-right">
                {v.value === null ? <Missing /> : (
                  <>
                    <span className="font-bold">{v.value} {d.unit}</span>
                    {v.calculated && <span className="ml-2 text-xs text-muted-foreground">calculated</span>}
                  </>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
