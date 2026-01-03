import mongoose, { Schema, Document, Model } from "mongoose";
import { TeamMemberStatus } from "../types";

export interface ITeamMember extends Document {
  email: string;
  nombre: string;
  xalenge: mongoose.Types.ObjectId;
  supervisorEmail: string;
  supervisorNombre: string;
  status: TeamMemberStatus;
  invitadoAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const TeamMemberSchema = new Schema<ITeamMember>(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    nombre: {
      type: String,
      required: true,
      trim: true,
    },
    xalenge: {
      type: Schema.Types.ObjectId,
      ref: "Xalenge",
      required: true,
    },
    supervisorEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    supervisorNombre: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["Creado", "Invitado", "Suspendido", "Eliminado"],
      default: "Creado",
    },
    invitadoAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Índices
TeamMemberSchema.index({ email: 1, xalenge: 1 }, { unique: true });
TeamMemberSchema.index({ xalenge: 1, status: 1 });

const TeamMember: Model<ITeamMember> =
  mongoose.models.TeamMember ||
  mongoose.model<ITeamMember>("TeamMember", TeamMemberSchema);

export default TeamMember;


