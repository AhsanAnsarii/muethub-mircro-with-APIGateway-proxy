import mongoose, { Document, Schema, Types } from "mongoose";

export interface InterfaceBatch extends Document {
    batch_name: string;
    students: Types.ObjectId[];
    batch_resources: Types.ObjectId[];
    department_id?:Types.ObjectId | null
}

const batchSchema = new Schema<InterfaceBatch>({

    batch_name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    students: [
        {
            type: Schema.Types.ObjectId,
            ref: "User",
        }
    ],
    batch_resources: [
        {
            type: Schema.Types.ObjectId,
            ref: "Resource"
        }
    ],
    department_id: {
        type: Schema.Types.ObjectId,
        ref: "Department",
        required: false,
        default: null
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