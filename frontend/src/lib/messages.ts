/** Dịch thông báo lỗi API sang tiếng Việt */
const API_ERROR_MAP: Record<string, string> = {
  "Not authenticated": "Bạn chưa đăng nhập",
  "Invalid token": "Phiên đăng nhập không hợp lệ",
  "User not found": "Không tìm thấy tài khoản",
  "Admin access required": "Cần quyền quản trị",
  "Invalid credentials": "Email hoặc mật khẩu không đúng",
  "Account disabled": "Tài khoản đã bị khóa",
  "Email already registered": "Email đã được đăng ký",
  "Listing not found": "Không tìm thấy tin đăng",
  "Car not found": "Không tìm thấy xe",
  "Cannot edit listing in current status": "Không thể sửa tin ở trạng thái hiện tại",
  "Listing cannot be submitted": "Không thể gửi duyệt tin này",
  "At least one image is required": "Cần ít nhất một ảnh xe",
  "Cannot upload images in current status": "Không thể tải ảnh ở trạng thái hiện tại",
  "Invalid file type": "Định dạng file không hợp lệ",
  "File too large (max 10MB)": "File quá lớn (tối đa 10MB)",
};

export function translateApiError(message: string): string {
  return API_ERROR_MAP[message] ?? message;
}
