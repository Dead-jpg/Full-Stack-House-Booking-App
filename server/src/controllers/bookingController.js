import { Booking } from '../models/Booking.js';
import { Listing } from '../models/Listing.js';
import { AppError } from '../utils/appError.js';
// @desc    Create new booking / reservation
// @route   POST /api/bookings
// @access  Public / Authenticated
export const createBooking = async (req, res, next) => {
    try {
        const { listingId, checkIn, checkOut, nights: requestedNights, guests, guestInfo, paymentMethod = 'upi', } = req.body;
        if (!listingId || !checkIn || !checkOut) {
            return next(new AppError('listingId, checkIn, and checkOut are required', 400));
        }
        // 1. Fetch listing to get real pricing
        const listing = await Listing.findById(listingId);
        if (!listing) {
            return next(new AppError(`Listing not found with id ${listingId}`, 404));
        }
        // 2. Conflict prevention: check if dates overlap with an existing confirmed booking
        const reqCheckIn = new Date(checkIn);
        const reqCheckOut = new Date(checkOut);
        const conflictingBooking = await Booking.findOne({
            listingId: listing._id,
            status: 'confirmed',
            $or: [
                {
                    checkIn: { $lt: reqCheckOut },
                    checkOut: { $gt: reqCheckIn },
                },
            ],
        });
        if (conflictingBooking) {
            return next(new AppError(`These dates are already booked for this property (reserved ${new Date(conflictingBooking.checkIn).toLocaleDateString()} to ${new Date(conflictingBooking.checkOut).toLocaleDateString()}). Please select different dates.`, 409));
        }
        // 3. Calculate nights if not provided
        let nights = Number(requestedNights);
        if (!nights || isNaN(nights) || nights < 1) {
            const start = reqCheckIn.getTime();
            const end = reqCheckOut.getTime();
            const diffTime = Math.abs(end - start);
            nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;
        }
        // 4. Calculate verified pricing
        const perNight = listing.price.perNight;
        const subtotal = perNight * nights;
        const cleaningFee = listing.price.cleaningFee || 0;
        const serviceFeePercent = listing.price.serviceFeePercent || 12;
        const serviceFee = Math.round(subtotal * (serviceFeePercent / 100));
        const total = subtotal + cleaningFee + serviceFee;
        // 4. Guest info fallback
        const resolvedGuestInfo = {
            name: guestInfo?.name || req.user?.name || 'Guest Traveler',
            email: guestInfo?.email || req.user?.email || 'guest@wayfound.stay',
            phone: guestInfo?.phone || req.user?.phone || '+91 98765 43210',
            specialRequests: guestInfo?.specialRequests || '',
        };
        // 5. Create reservation
        const booking = await Booking.create({
            listingId: listing._id,
            userId: req.user?._id,
            guestInfo: resolvedGuestInfo,
            checkIn,
            checkOut,
            nights,
            guests: guests || { adults: 1, children: 0, infants: 0, pets: 0 },
            pricing: {
                perNight,
                subtotal,
                cleaningFee,
                serviceFee,
                total,
                currency: 'INR',
            },
            paymentMethod,
            paymentStatus: 'paid',
            status: 'confirmed',
        });
        const populatedBooking = await Booking.findById(booking._id).populate('listing');
        res.status(201).json({
            success: true,
            message: 'Reservation confirmed successfully',
            data: populatedBooking,
        });
    }
    catch (error) {
        next(error);
    }
};
// @desc    Get user's bookings (or all if admin)
// @route   GET /api/bookings
// @access  Private / Authenticated
export const getBookings = async (req, res, next) => {
    try {
        const query = {};
        // If not admin, restrict to logged-in user
        if (req.user?.role !== 'admin') {
            if (req.user?._id) {
                query.userId = req.user._id;
            }
        }
        const bookings = await Booking.find(query)
            .populate('listing')
            .sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            count: bookings.length,
            data: bookings,
        });
    }
    catch (error) {
        next(error);
    }
};
// @desc    Get single booking by ID
// @route   GET /api/bookings/:id
// @access  Public / Authenticated
export const getBookingById = async (req, res, next) => {
    try {
        const booking = await Booking.findById(req.params.id).populate('listing');
        if (!booking) {
            return next(new AppError(`Booking not found with id ${req.params.id}`, 404));
        }
        res.status(200).json({
            success: true,
            data: booking,
        });
    }
    catch (error) {
        next(error);
    }
};
// @desc    Update booking status (confirmed, cancelled, completed)
// @route   PATCH /api/bookings/:id/status
// @access  Private (Admin / Host / User)
export const updateBookingStatus = async (req, res, next) => {
    try {
        const { status, cancellationReason } = req.body;
        const booking = await Booking.findByIdAndUpdate(req.params.id, { status, cancellationReason }, { new: true, runValidators: true }).populate('listing');
        if (!booking) {
            return next(new AppError(`Booking not found with id ${req.params.id}`, 404));
        }
        res.status(200).json({
            success: true,
            data: booking,
        });
    }
    catch (error) {
        next(error);
    }
};
// @desc    Cancel booking
// @desc    Cancel booking (Instant Automatic Cancellation & Auto Refund with ₹1,000 fee)
// @route   DELETE /api/bookings/:id
// @route   PATCH  /api/bookings/:id/cancel
// @access  Private
export const cancelBooking = async (req, res, next) => {
    try {
        const { reason = 'Cancelled by guest' } = req.body;
        const existingBooking = await Booking.findById(req.params.id);
        if (!existingBooking) {
            return next(new AppError(`Booking not found with id ${req.params.id}`, 404));
        }
        const totalPaid = existingBooking.pricing?.total || 0;
        const cancellationFee = 1000;
        const refundAmount = Math.max(0, totalPaid - cancellationFee);
        const booking = await Booking.findByIdAndUpdate(req.params.id, {
            status: 'cancelled',
            cancellationReason: reason,
            paymentStatus: 'refunded',
        }, { new: true }).populate('listing');
        res.status(200).json({
            success: true,
            message: 'Cancellation done successfully. Your refund of ₹' + refundAmount.toLocaleString('en-IN') + ' (after ₹1,000 cancellation fee) has been processed automatically to your original payment method.',
            data: {
                ...(booking ? booking.toObject() : {}),
                refundSummary: {
                    totalPaid,
                    cancellationFee,
                    refundAmount,
                    currency: 'INR',
                    status: 'refunded',
                    processedAt: new Date().toISOString(),
                },
            },
        });
    }
    catch (error) {
        next(error);
    }
};
// @desc    Get all booked date ranges and individual days for a listing
// @route   GET /api/bookings/listing/:listingId/booked-dates
// @access  Public
export const getBookedDatesByListing = async (req, res, next) => {
    try {
        const { listingId } = req.params;
        const bookings = await Booking.find({
            listingId,
            status: { $in: ['confirmed', 'completed'] },
        }).select('checkIn checkOut');
        const bookedRanges = bookings.map((b) => ({
            checkIn: b.checkIn,
            checkOut: b.checkOut,
        }));
        // Generate individual date strings YYYY-MM-DD
        const bookedDatesSet = new Set();
        bookings.forEach((b) => {
            const cur = new Date(b.checkIn);
            const end = new Date(b.checkOut);
            while (cur < end) {
                bookedDatesSet.add(cur.toISOString().split('T')[0]);
                cur.setDate(cur.getDate() + 1);
            }
        });
        res.status(200).json({
            success: true,
            listingId,
            bookedRanges,
            bookedDates: Array.from(bookedDatesSet).sort(),
        });
    }
    catch (error) {
        next(error);
    }
};
