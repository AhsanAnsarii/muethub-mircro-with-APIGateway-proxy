import mongoose, { Schema } from "mongoose";

const otpSchema = new Schema({
    user_id: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    otp: {
        type: Number,
        required: true
    },
    timestamps: {
        type: Date,
        default: Date.now,
        required: true,
        get: (timestamps: Date) => timestamps.getTime(),
        set: (timestamps: Date) => new Date(timestamps)
    }

}, {
    toJSON: {
        transform(doc, ret) {
            delete ret.__v;
        }
    },
    timestamps: false
})

export const Otp = mongoose.model("Otp", otpSchema)