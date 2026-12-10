import { z } from 'zod';

export const ArchitectDesignSchema = z.object({
  summary: z.string().min(1),
  classification: z.enum(['feature', 'bug']),
  assumptions: z.array(z.string()),
  openQuestions: z.array(z.string()),
  affectedComponents: z.array(z.enum(['frontend', 'backend', 'infra'])),
  implementationPlan: z.array(z.object({ file: z.string(), action: z.enum(['create', 'update', 'delete']), details: z.string() })),
  contracts: z.array(z.string()),
  testPlan: z.array(z.string()),
  acceptanceCriteria: z.array(z.string()),
  risks: z.array(z.string()),
  rollback: z.string()
});

export const FileOperationSchema = z.object({
  action: z.enum(['create', 'update', 'delete']),
  path: z.string().min(1),
  content: z.string().optional(),
  patch: z.string().optional()
});
export const DeveloperOutputSchema = z.object({ operations: z.array(FileOperationSchema).max(40), summary: z.string(), testNotes: z.array(z.string()) });

export const ReviewerOutputSchema = z.object({
  verdict: z.enum(['approve', 'request_changes']),
  summary: z.string(),
  comments: z.array(z.object({ path: z.string(), line: z.number().int().positive(), severity: z.enum(['blocking', 'suggestion']), message: z.string(), suggestedFix: z.string().optional() }))
});
