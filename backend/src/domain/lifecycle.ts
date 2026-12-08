import {
  ALLOWED_ACTIONS_BY_STATUS,
  ORDER_STATUS_LABELS,
  ORDER_TRANSITIONS,
  type OrderAction,
  type OrderStatus,
} from "@bantuin/shared";
import { conflict } from "../lib/app-error.js";

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

export function assertOrderTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransitionOrder(from, to)) {
    throw conflict(
      "INVALID_STATE_TRANSITION",
      `Perpindahan status dari ${ORDER_STATUS_LABELS[from]} (${from}) ke ${ORDER_STATUS_LABELS[to]} (${to}) tidak diizinkan.`,
    );
  }
}

export function getAllowedActions(status: OrderStatus): readonly OrderAction[] {
  return ALLOWED_ACTIONS_BY_STATUS[status];
}
