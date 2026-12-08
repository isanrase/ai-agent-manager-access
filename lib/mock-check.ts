import "server-only";

import { checkoutUrls } from "@/lib/checkout.server";
import {
  mockFollowerSet,
  mockMissingSet,
  mockUnavailableSet,
} from "@/lib/mode";
import type { PublicCheck } from "@/lib/types";

export function checkMock(username: string): PublicCheck {
  const key = username.toLowerCase();
  if (mockUnavailableSet().has(key)) return { status: "unavailable" };
  if (mockMissingSet().has(key)) return { status: "not_found", username };
  if (mockFollowerSet().has(key)) {
    const checkout = checkoutUrls();
    if (!checkout) return { status: "unavailable" };
    return {
      status: "following",
      username,
      name: null,
      checkout,
    };
  }
  return { status: "not_following", username, throttled: false };
}
