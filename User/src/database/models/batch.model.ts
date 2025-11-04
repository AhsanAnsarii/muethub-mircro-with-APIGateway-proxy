import mongoose, { Document, Schema } from "mongoose";

export interface InterfaceBatch extends Document {
    batch_id: string;
    batch_name: string;
    dept_id: string;
}

const batchSchema = new Schema<InterfaceBatch>({
    batch_id: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    batch_name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    dept_id: {
        type: String,
        required: true
    },
}, {
    toJSON: {
        transform(doc, ret) {
            delete ret.__v;
        }
    },
    timestamps: false
})

export const Batch = mongoose.model<InterfaceBatch>("Batch", batchSchema)