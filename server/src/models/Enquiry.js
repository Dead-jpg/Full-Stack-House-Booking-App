import mongoose, { Schema } from 'mongoose';
const EnquirySchema = new Schema({
    _id: {
        type: String,
        default: () => `enq-${new mongoose.Types.ObjectId().toString()}`,
    },
    serviceId: {
        type: String,
        ref: 'Service',
    },
    serviceTitle: {
        type: String,
        required: true,
    },
    villaName: {
        type: String,
        required: true,
    },
    dates: {
        type: String,
        required: true,
    },
    guestCount: {
        type: Number,
        required: true,
        min: 1,
    },
    dietaryPreferences: {
        type: String,
        default: '',
    },
    specialRequests: {
        type: String,
        default: '',
    },
    contactName: {
        type: String,
        required: true,
        trim: true,
    },
    contactEmail: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
    },
    contactPhone: {
        type: String,
        required: true,
        trim: true,
    },
    status: {
        type: String,
        enum: ['pending', 'in-review', 'confirmed', 'fulfilled'],
        default: 'pending',
    },
}, {
    timestamps: true,
    _id: false,
});
export const Enquiry = mongoose.model('Enquiry', EnquirySchema);
