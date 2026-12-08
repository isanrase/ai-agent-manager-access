import { handleAllowlist } from "@/lib/handle-allowlist";

export async function POST(request: Request) {
  return handleAllowlist(request);
}
