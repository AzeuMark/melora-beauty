import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface AuditDocument extends Document {
  actor: Types.ObjectId;
  action: string;
  target: string;
  reason?: string;
  changes?: Record<string, unknown>;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const auditSchema = new Schema<AuditDocument>(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true, trim: true, maxlength: 100 },
    target: { type: String, required: true, trim: true, maxlength: 160 },
    reason: { type: String, trim: true, maxlength: 300 },
    changes: { type: Schema.Types.Mixed },
    version: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

auditSchema.index({ target: 1, createdAt: -1 });
auditSchema.index({ actor: 1, createdAt: -1 });

export const AuditModel: Model<AuditDocument> =
  mongoose.models.Audit || mongoose.model<AuditDocument>('Audit', auditSchema, 'audit');

export async function recordAudit(entry: {
  actor: string | Types.ObjectId;
  action: string;
  target: string;
  reason?: string;
  changes?: Record<string, unknown>;
  session?: mongoose.ClientSession;
}): Promise<void> {
  await AuditModel.create(
    [
      {
        actor: entry.actor,
        action: entry.action,
        target: entry.target,
        reason: entry.reason,
        changes: entry.changes,
      },
    ],
    entry.session ? { session: entry.session } : undefined,
  );
}
