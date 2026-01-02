export function setAuthCookie(token: string) {
    // Set cookie with SameSite=Lax to ensure it's sent with same-origin requests
    document.cookie = `wp_auth=${token}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
}

export function getAuthToken(): string | null {
    if (typeof document === 'undefined') return null;
    const match = document.cookie.match(/wp_auth=([^;]+)/);
    return match ? match[1] : null;
}

export function clearAuthCookie() {
    document.cookie = 'wp_auth=; path=/; max-age=0; SameSite=Lax';
}
