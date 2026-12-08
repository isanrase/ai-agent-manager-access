import { handleCheck } from "@/lib/handle-check";

export async function POST(request: Request) {
  return handleCheck(request);
}
