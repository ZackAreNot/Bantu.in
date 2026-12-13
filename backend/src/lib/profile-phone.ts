import { MOBILE_PHONE_ERROR, normalizeMobilePhone } from "@bantuin/shared";
import { z } from "zod";

export const profilePhoneSchema = z.string({ required_error: MOBILE_PHONE_ERROR, invalid_type_error: MOBILE_PHONE_ERROR })
  .max(25, MOBILE_PHONE_ERROR)
  .transform((value, ctx) => {
    const phone = normalizeMobilePhone(value);
    if (phone === null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: MOBILE_PHONE_ERROR });
      return z.NEVER;
    }
    return phone;
  });
