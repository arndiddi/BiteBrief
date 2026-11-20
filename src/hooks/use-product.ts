import { useQuery } from "@tanstack/react-query";
import { getProduct } from "@/lib/off";

export function useProduct(barcode: string | undefined) {
  return useQuery({
    queryKey: ["product", barcode],
    queryFn: () => {
      if (!barcode) throw new Error("Product identifier missing");
      return getProduct(barcode);
    },
    enabled: !!barcode,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  });
}