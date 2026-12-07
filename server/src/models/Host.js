import mongoose, { Schema } from 'mongoose';
const HostSchema = new Schema({
    _id: {
        type: String,
        default: () => `host-${new mongoose.Types.ObjectId().toString()}`,
    },
    userId: {
        type: String,
        ref: 'User',
    },
    name: {
        type: String,
        required: [true, 'Host name is required'],
        trim: true,
    },
    avatar: {
        type: String,
        required: [true, 'Host avatar is required'],
    },
    isSuperhost: {
        type: Boolean,
        default: false,
    },
    joinedDate: {
        type: String,
        default: () => `Joined ${new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}`,
    },
    responseRate: {
        type: Number,
        default: 100,
        min: 0,
        max: 100,
    },
    responseTime: {
        type: String,
        default: 'within an hour',
    },
    bio: {
        type: String,
        required: [true, 'Host bio is required'],
    },
    rating: {
        type: Number,
        default: 5.0,
        min: 0,
        max: 5,
    },
    reviewCount: {
        type: Number,
        default: 0,
    },
}, {
    timestamps: true,
    _id: false,
});
export const Host = mongoose.model('Host', HostSchema);
