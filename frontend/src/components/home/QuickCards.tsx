import Link from "next/link";

const cards = [
  {
    href: "/cars?condition=used",
    icon: "🚗",
    title: "Ô tô cũ",
    desc: "Xe đã qua sử dụng, giá tốt",
  },
  {
    href: "/cars?condition=new",
    icon: "✨",
    title: "Ô tô mới",
    desc: "Xe mới 100%, chính hãng",
  },
  {
    href: "/cars",
    icon: "💰",
    title: "Giá xe",
    desc: "Tham khảo giá thị trường",
  },
  {
    href: "/dashboard/listings/new",
    icon: "📋",
    title: "Bán xe",
    desc: "Đăng tin bán nhanh chóng",
  },
];

export default function QuickCards() {
  return (
    <section className="home-quick" aria-label="Danh mục nhanh">
      <div className="home-quick__grid">
        {cards.map((card) => (
          <Link key={card.title} href={card.href} className="home-quick__card">
            <div className="home-quick__icon" aria-hidden="true">
              {card.icon}
            </div>
            <div className="home-quick__text">
              <h3>{card.title}</h3>
              <p>{card.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
