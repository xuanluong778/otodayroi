/**
 * Safe Next.js dev starter — tránh lỗi 500 / layout.css 404 do cache .next hỏng
 * (thường xảy ra khi chạy `npm run build` rồi `npm run dev` cùng thư mục .next).
 */
import { existsSync, rmSync } from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const nextDir = path.join(root, ".next");
const port = process.env.PORT || "3050";

function shouldCleanCache() {
  if (process.env.CLEAN_NEXT === "1") return true;
  if (!existsSync(nextDir)) return false;
  // Production build artifacts break `next dev` (missing chunk modules → 500).
  if (existsSync(path.join(nextDir, "BUILD_ID"))) return true;
  if (existsSync(path.join(nextDir, "standalone"))) return true;
  return false;
}

if (shouldCleanCache()) {
  rmSync(nextDir, { recursive: true, force: true });
  console.log("[dev] Đã xóa cache .next cũ — khởi động dev server sạch.");
}

const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");

const child = spawn(process.execPath, [nextBin, "dev", "--port", port], {
  cwd: root,
  stdio: "inherit",
});

child.on("exit", (code) => process.exit(code ?? 0));
