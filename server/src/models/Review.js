import mongoose, { Schema } from 'mongoose';
const ReviewSchema = new Schema({
    _id: {
        type: String,
        default: () => `rev-${new mongoose.Types.ObjectId().toString()}`,
    },
    listingId: {
        type: String,
        ref: 'Listing',
        required: [true, 'Listing ID is required'],
        index: true,
    },
    userId: {
        type: String,
        ref: 'User',
    },
    userName: {
        type: String,
        required: [true, 'User name is required'],
        trim: true,
    },
    userAvatar: {
        type: String,
        default: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
    },
    date: {
        type: String,
        default: () => new Date().toLocaleString('default', { month: 'long', year: 'numeric' }),
    },
    comment: {
        type: String,
        required: [true, 'Review comment is required'],
        trim: true,
    },
    cleanliness: { type: Number, default: 5, min: 1, max: 5 },
    accuracy: { type: Number, default: 5, min: 1, max: 5 },
    communication: { type: Number, default: 5, min: 1, max: 5 },
    locationRating: { type: Number, default: 5, min: 1, max: 5 },
    value: { type: Number, default: 5, min: 1, max: 5 },
}, {
    timestamps: true,
    _id: false,
});
export const Review = mongoose.model('Review', ReviewSchema);
