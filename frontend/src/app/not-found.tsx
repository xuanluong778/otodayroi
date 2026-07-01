import Link from "next/link";

export default function NotFound() {
  return (
    <div style={{ maxWidth: 480, margin: "80px auto", padding: "0 20px", textAlign: "center" }}>
      <h1 style={{ fontSize: "4rem", margin: 0, color: "#1565c0" }}>404</h1>
      <h2 style={{ marginTop: 8 }}>Không tìm thấy trang</h2>
      <p style={{ color: "#5a6b7d" }}>Trang bạn truy cập không tồn tại hoặc đã bị xóa.</p>
      <Link
        href="/"
        style={{
          display: "inline-block",
          marginTop: 24,
          padding: "12px 24px",
          background: "#1565c0",
          color: "#fff",
          borderRadius: 10,
          textDecoration: "none",
          fontWeight: 600,
        }}
      >
        Về trang chủ
      </Link>
    </div>
  );
}
