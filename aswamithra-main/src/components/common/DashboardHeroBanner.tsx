import React, { useMemo } from "react";
import { useHeroBanners } from "@/hooks/useApi";

type HeroRole = "all" | "farmer" | "b2b" | "customer";

interface DashboardHeroBannerProps {
  role: Exclude<HeroRole, "all">;
  className?: string;
}

const roleDefaults: Record<Exclude<HeroRole, "all">, { title: string; subtitle: string }> = {
  farmer: {
    title: "Grow, List, and Sell with Confidence",
    subtitle: "Showcase your produce to businesses and customers with transparent pricing.",
  },
  b2b: {
    title: "Smart Procurement Starts Here",
    subtitle: "Discover quality farm produce with reliable supply and real-time updates.",
  },
  customer: {
    title: "Fresh from Farms to Your Home",
    subtitle: "Buy trusted, fresh produce directly from verified farmers.",
  },
};

const DashboardHeroBanner: React.FC<DashboardHeroBannerProps> = ({ role, className = "" }) => {
  const { data: heroBanners } = useHeroBanners();

  const activeBanner = useMemo(() => {
    const banners = Array.isArray(heroBanners) ? heroBanners : [];
    const byRole = banners.find((banner: any) => banner.role === role && banner.isActive !== false && banner.imageUrl);
    if (byRole) return byRole;
    return banners.find((banner: any) => banner.role === "all" && banner.isActive !== false && banner.imageUrl) || null;
  }, [heroBanners, role]);

  if (!activeBanner?.imageUrl) return null;

  const fallback = roleDefaults[role];
  const title = activeBanner.title || fallback.title;
  const subtitle = activeBanner.subtitle || fallback.subtitle;

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border border-white/20 shadow-lg ${className}`}
      style={{
        backgroundImage: `url(${activeBanner.imageUrl})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/40 to-black/25" />
      <div className="relative p-5 sm:p-8 text-white">
        <h2 className="text-xl sm:text-2xl font-bold leading-tight">{title}</h2>
        <p className="mt-2 text-sm sm:text-base text-white/90 max-w-2xl">{subtitle}</p>
      </div>
    </section>
  );
};

export default DashboardHeroBanner;
