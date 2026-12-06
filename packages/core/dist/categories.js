import { z } from "zod";
export const CategoryRuleSchema = z
    .object({
    id: z.string().min(1),
    categoryId: z.string().min(1),
    keyword: z.string().trim().min(1).nullable().optional(),
    mcc: z.number().int().min(0).max(9999).nullable().optional(),
    priority: z.number().int().default(0),
    active: z.boolean().default(true),
})
    .refine((rule) => rule.keyword != null || rule.mcc != null, {
    message: "A category rule must define a keyword or an MCC",
});
export const TransactionForCategorizationSchema = z.object({
    description: z.string(),
    mcc: z.number().int().min(0).max(9999).nullable().optional(),
});
function normalizeText(value) {
    return value
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLocaleLowerCase("pt-BR");
}
function matches(transaction, rule) {
    const matchesMcc = rule.mcc != null && transaction.mcc === rule.mcc;
    const matchesKeyword = rule.keyword != null &&
        normalizeText(transaction.description).includes(normalizeText(rule.keyword));
    return matchesMcc || matchesKeyword;
}
export function categorizeTransaction(transaction, rules) {
    const validTransaction = TransactionForCategorizationSchema.parse(transaction);
    const validRules = rules.map((rule) => CategoryRuleSchema.parse(rule));
    const matchingRules = validRules
        .filter((rule) => rule.active && matches(validTransaction, rule))
        .sort((left, right) => right.priority - left.priority ||
        Number(right.mcc != null) - Number(left.mcc != null) ||
        left.id.localeCompare(right.id));
    return matchingRules[0]?.categoryId ?? null;
}
