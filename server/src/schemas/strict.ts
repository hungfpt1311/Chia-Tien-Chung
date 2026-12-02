import { z } from 'zod'

// Options for z.strictObject: unknown keys get a Vietnamese message instead of zod's English default.
export const strictOptions = {
  error: (issue: z.core.$ZodRawIssue) =>
    issue.code === 'unrecognized_keys' ? `Trường không được hỗ trợ: ${issue.keys.join(', ')}.` : undefined,
}
