import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'

/**
 * Đọc trạng thái JWT: hợp lệ, hết hạn hay sai định dạng.
 * Tách ra ngoài component (Date.now() không thuần; không dựng JSX trong try/catch).
 */
const readTokenState = (token: string): 'valid' | 'expired' | 'invalid' => {
    try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        return payload.exp * 1000 < Date.now() ? 'expired' : 'valid'
    } catch {
        return 'invalid'
    }
}

export const PrivateRoute = () => {
    const token = useAuthStore(s => s.token)
    const user = useAuthStore(s => s.user)
    const logout = useAuthStore(s => s.logout)

    // Token hết hạn hoặc sai định dạng → logout ngay thay vì đợi API call thất bại
    if (token && readTokenState(token) !== 'valid') {
        logout()
        return <Navigate to="/login" replace />
    }

    if (!token || !user) {
        return <Navigate to="/login" replace />
    }

    return <Outlet />
}