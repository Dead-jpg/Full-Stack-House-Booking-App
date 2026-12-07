import mongoose, { Schema } from 'mongoose';
const LoginHistorySchema = new Schema({
    timestamp: {
        type: Date,
        default: Date.now,
    },
    ip: {
        type: String,
        default: '127.0.0.1',
    },
    userAgent: {
        type: String,
        default: '',
    },
    status: {
        type: String,
        enum: ['success', 'failed'],
        default: 'success',
    },
    failureReason: {
        type: String,
    },
}, { _id: false });
const AdminSchema = new Schema({
    _id: {
        type: String,
        default: () => `admin-${new mongoose.Types.ObjectId().toString()}`,
    },
    userId: {
        type: String,
        ref: 'User',
        index: true,
    },
    name: {
        type: String,
        required: [true, 'Admin name is required'],
        trim: true,
    },
    email: {
        type: String,
        required: [true, 'Admin email is required'],
        unique: true,
        lowercase: true,
        trim: true,
        index: true,
    },
    avatar: {
        type: String,
        default: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    },
    phone: {
        type: String,
        trim: true,
    },
    role: {
        type: String,
        enum: ['superadmin', 'admin', 'moderator'],
        default: 'admin',
    },
    permissions: {
        type: [String],
        default: [
            'manage_bookings',
            'manage_properties',
            'manage_users',
            'manage_reviews',
            'export_reports',
            'view_analytics',
        ],
    },
    status: {
        type: String,
        enum: ['active', 'suspended', 'inactive'],
        default: 'active',
    },
    lastLoginAt: {
        type: Date,
        default: Date.now,
    },
    lastLoginIp: {
        type: String,
        default: '127.0.0.1',
    },
    lastLoginUserAgent: {
        type: String,
        default: 'Unknown Browser',
    },
    loginCount: {
        type: Number,
        default: 1,
    },
    loginHistory: {
        type: [LoginHistorySchema],
        default: [],
    },
    metadata: {
        type: Schema.Types.Mixed,
        default: {},
    },
}, {
    timestamps: true,
    _id: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});
AdminSchema.virtual('user', {
    ref: 'User',
    localField: 'userId',
    foreignField: '_id',
    justOne: true,
});
export const Admin = mongoose.model('Admin', AdminSchema);
