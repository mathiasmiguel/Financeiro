import { z } from "zod";
export declare const CategoryRuleSchema: z.ZodObject<{
    id: z.ZodString;
    categoryId: z.ZodString;
    keyword: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    mcc: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    priority: z.ZodDefault<z.ZodNumber>;
    active: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export declare const TransactionForCategorizationSchema: z.ZodObject<{
    description: z.ZodString;
    mcc: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
}, z.core.$strip>;
export type CategoryRule = z.infer<typeof CategoryRuleSchema>;
export type TransactionForCategorization = z.infer<typeof TransactionForCategorizationSchema>;
export declare function categorizeTransaction(transaction: TransactionForCategorization, rules: readonly CategoryRule[]): string | null;
