
import mongoose, { Document, Schema, Types } from "mongoose";

export interface InterfaceDepartment extends Document {
    dept_id: string;
    dept_name: string;
    chat_group_id: string;
    muet_group_id: string;
}

const departmentSchema = new Schema<InterfaceDepartment>({
    dept_id: {
        type: String,
        unique: true,
        required: true,
        trim: true,
    },
    dept_name: {
        type: String,
        unique: true,
        required: true,
        trim: true,
    },
    chat_group_id: {
        type: String,
    },
    muet_group_id: {
        type: String,
    },
}, {
    toJSON: {
        transform(doc, ret) {
            delete ret.__v
        }
    },
    timestamps: false
})

export const Department = mongoose.model<InterfaceDepartment>("Department", departmentSchema)