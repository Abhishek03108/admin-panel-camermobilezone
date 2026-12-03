// Mirrors backend `src/constants/enums.js` exactly — keep in sync.

export const CONDITION_GRADES = [
  "Grade A+ (Like New)",
  "Grade A (Excellent)",
  "Grade B (Very Good)",
];

export const PAYMENT_STATUSES = ["Pending", "Verified", "Rejected"];

export const ORDER_STATUSES = [
  "Payment Verification Pending",
  "Payment Verified",
  "Order Confirmed",
  "Packed",
  "Shipped",
  "Out For Delivery",
  "Delivered",
  "Cancelled",
  "Refunded",
];

// Must match REFUND_REASONS / REFUND_METHODS in the backend's constants/enums.js.
export const REFUND_REASONS = [
  "Not shipped within 7 days",
  "Customer cancelled",
  "Out of stock",
  "Defective / not as described",
  "Damaged in transit",
  "Wrong item delivered",
  "Delivery failed",
  "Duplicate / extra payment",
  "Other",
];
export const REFUND_METHODS = ["Bank Transfer", "eSewa", "Khalti", "Fonepay / QR", "Cash", "Other"];

export const NEXT_ORDER_STATUSES = [
  "Order Confirmed",
  "Packed",
  "Shipped",
  "Out For Delivery",
  "Delivered",
  "Cancelled",
];

export const DELIVERY_STATUSES = [
  "Not Dispatched",
  "Packed",
  "Shipped",
  "Out For Delivery",
  "Delivered",
  "Delivery Failed",
  "Returned",
];

export const COUNTRY_CODES = ["Nepal", "India"];

export const CONTACT_REASONS = [
  "Order Support",
  "Product Enquiry",
  "Warranty Claim",
  "Bulk / Corporate Order",
  "Sell Your Device",
  "Other",
];
