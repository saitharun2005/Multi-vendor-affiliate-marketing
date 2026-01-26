/**
 * Authentication utility functions
 */

export type InputType = 'email' | 'phone' | 'unknown';

/**
 * Detect if input is email or phone number
 */
export function detectInputType(input: string): InputType {
    const trimmed = input.trim();

    // Check for email pattern
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (emailRegex.test(trimmed)) {
        return 'email';
    }

    // Check for phone pattern (supports various formats)
    const phoneRegex = /^[\d\s\-\+\(\)]+$/;
    const digitsOnly = trimmed.replace(/[\s\-\(\)]/g, '');

    if (phoneRegex.test(trimmed) && digitsOnly.length >= 10) {
        return 'phone';
    }

    return 'unknown';
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
}

/**
 * Validate phone number format
 */
export function validatePhone(phone: string): boolean {
    const digitsOnly = phone.replace(/[\s\-\(\)\+]/g, '');
    return digitsOnly.length >= 10 && digitsOnly.length <= 15;
}

/**
 * Format phone number for display
 */
export function formatPhoneNumber(phone: string): string {
    const digitsOnly = phone.replace(/[\s\-\(\)\+]/g, '');

    // Format as +1 (XXX) XXX-XXXX for US numbers
    if (digitsOnly.length === 10) {
        return `+1 (${digitsOnly.slice(0, 3)}) ${digitsOnly.slice(3, 6)}-${digitsOnly.slice(6)}`;
    }

    // Format international numbers
    if (digitsOnly.length > 10) {
        const countryCode = digitsOnly.slice(0, digitsOnly.length - 10);
        const number = digitsOnly.slice(-10);
        return `+${countryCode} ${number.slice(0, 3)} ${number.slice(3, 6)} ${number.slice(6)}`;
    }

    return phone;
}

/**
 * Normalize phone number for API calls (E.164 format)
 */
export function normalizePhoneNumber(phone: string): string {
    const digitsOnly = phone.replace(/[\s\-\(\)\+]/g, '');

    // Add +1 for US numbers if not present
    if (digitsOnly.length === 10) {
        return `+1${digitsOnly}`;
    }

    // Add + if not present
    if (!phone.startsWith('+')) {
        return `+${digitsOnly}`;
    }

    return `+${digitsOnly}`;
}

/**
 * Validate password strength
 */
export function validatePassword(password: string): {
    isValid: boolean;
    errors: string[];
} {
    const errors: string[] = [];

    if (password.length < 6) {
        errors.push('Password must be at least 6 characters long');
    }

    if (password.length > 0 && password.length < 6) {
        errors.push('Password is too short');
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}

/**
 * Check if passwords match
 */
export function passwordsMatch(password: string, confirmPassword: string): boolean {
    return password === confirmPassword && password.length > 0;
}
