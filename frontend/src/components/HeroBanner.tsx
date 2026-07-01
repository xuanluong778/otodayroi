import Link from "next/link";

export default function HeroBanner() {
  return (
    <section className="relative w-full overflow-hidden bg-[#0a0e14]">
      <div className="relative w-full">
        {/* Native img: tránh Next.js nén WebP làm mờ ảnh */}
        <img
          src="/images/hero-banner@2x.png"
          srcSet="/images/hero-banner.png 1024w, /images/hero-banner@2x.png 2048w"
          sizes="100vw"
          alt="Ôtô Đây Rồi - Chọn đúng xe, chốt đúng giá"
          width={2048}
          height={746}
          fetchPriority="high"
          decoding="sync"
          className="block h-auto w-full"
          style={{ imageRendering: "auto" }}
        />

        {/* Overlay nhẹ — không làm mờ nội dung banner */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />

        <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-3 sm:justify-start sm:gap-4">
            <Link
              href="/cars"
              className="rounded-lg bg-amber-500 px-6 py-3 text-sm font-semibold text-black shadow-lg transition hover:bg-amber-400 sm:text-base"
            >
              Xem xe đang bán
            </Link>
            <Link
              href="/register"
              className="rounded-lg border-2 border-amber-400/80 bg-black/40 px-6 py-3 text-sm font-semibold text-amber-50 transition hover:bg-black/60 sm:text-base"
            >
              Đăng ký bán xe
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
