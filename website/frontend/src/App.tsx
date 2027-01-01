import { Suspense, useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { AnnouncementBar } from "./components/layout/AnnouncementBar";
import { Preloader } from "./components/layout/Preloader";
import { Navbar } from "./components/layout/Navbar";
import { HeroSkeleton } from "./components/hero/HeroSkeleton";
import type { TargetedRoute } from "./components/hero/HeroTripForm";
import { ErrorBoundary } from "./components/motion/ErrorBoundary";
import { lazyWithRetry } from "./components/motion/lazyWithRetry";
import {
  FooterSkeleton,
  RoutePageSkeleton,
  SectionBandSkeleton,
} from "./components/motion/SectionSkeleton";
import {
  PACKAGES_STORE_EVENT,
  type TourPackage,
  getManagedPackages,
} from "./data/packagesData";
import { isRunningStandalone } from "./data/pwaInstall";

const SecondSectionSkeleton = lazyWithRetry(() =>
  import("./components/sections/SecondSectionSkeleton").then((m) => ({
    default: m.SecondSectionSkeleton,
  }))
);
const PackagesPage = lazyWithRetry(() =>
  import("./components/sections/PackagesPage").then((m) => ({
    default: m.PackagesPage,
  }))
);
const PackageDetailPage = lazyWithRetry(() =>
  import("./components/sections/PackageDetailPage").then((m) => ({
    default: m.PackageDetailPage,
  }))
);
const BusServicesPage = lazyWithRetry(() =>
  import("./components/sections/BusServicesPage").then((m) => ({
    default: m.BusServicesPage,
  }))
);
const ReviewsPage = lazyWithRetry(() =>
  import("./components/sections/ReviewsPage").then((m) => ({
    default: m.ReviewsPage,
  }))
);
const CrmSystemPage = lazyWithRetry(() =>
  import("./components/sections/CrmSystemPage").then((m) => ({
    default: m.CrmSystemPage,
  }))
);
const PublicBillPage = lazyWithRetry(() =>
  import("./components/sections/PublicBillPage").then((m) => ({
    default: m.PublicBillPage,
  }))
);
const AboutSection = lazyWithRetry(() =>
  import("./components/sections/AboutSection").then((m) => ({
    default: m.AboutSection,
  }))
);
const AboutPage = lazyWithRetry(() =>
  import("./components/sections/AboutPage").then((m) => ({
    default: m.AboutPage,
  }))
);
const FourthSectionSkeleton = lazyWithRetry(() =>
  import("./components/sections/FourthSectionSkeleton").then((m) => ({
    default: m.FourthSectionSkeleton,
  }))
);
const ServicesSection = lazyWithRetry(() =>
  import("./components/sections/ServicesSection").then((m) => ({
    default: m.ServicesSection,
  }))
);
const FaqSection = lazyWithRetry(() =>
  import("./components/sections/ServicesSection").then((m) => ({
    default: m.FaqSection,
  }))
);
const ReviewsSection = lazyWithRetry(() =>
  import("./components/sections/ReviewsSection").then((m) => ({
    default: m.ReviewsSection,
  }))
);
const GallerySection = lazyWithRetry(() =>
  import("./components/sections/GalleryPage").then((m) => ({
    default: m.GallerySection,
  }))
);
const GalleryPage = lazyWithRetry(() =>
  import("./components/sections/GalleryPage").then((m) => ({
    default: m.GalleryPage,
  }))
);
const BlogPage = lazyWithRetry(() =>
  import("./components/sections/BlogPage").then((m) => ({
    default: m.BlogPage,
  }))
);
const LegalPolicyPage = lazyWithRetry(() =>
  import("./components/sections/LegalPolicyPage").then((m) => ({
    default: m.LegalPolicyPage,
  }))
);
import type { LegalPolicySlug } from "./components/sections/LegalPolicyPage";
const ContactSection = lazyWithRetry(() =>
  import("./components/sections/ContactSection").then((m) => ({
    default: m.ContactSection,
  }))
);
const ContactPage = lazyWithRetry(() =>
  import("./components/sections/ContactPage").then((m) => ({
    default: m.ContactPage,
  }))
);
const BookTripPage = lazyWithRetry(() =>
  import("./components/sections/BookTripPage").then((m) => ({
    default: m.BookTripPage,
  }))
);
const FooterSection = lazyWithRetry(() =>
  import("./components/layout/FooterSection").then((m) => ({
    default: m.FooterSection,
  }))
);

function getPackageFromHash(): TourPackage | null {
  const hash = window.location.hash;
  if (!hash.startsWith("#package/")) return null;
  const slug = hash.replace("#package/", "").trim();
  return getManagedPackages().find((item) => item.slug === slug) ?? null;
}

function isBusServicesRoute(): boolean {
  return (
    window.location.hash === "#bus-services" ||
    window.location.pathname.replace(/\/+$/, "") === "/bus-services"
  );
}

function isAdminRoute(): boolean {
  return (
    window.location.hash === "#admin" ||
    window.location.pathname.replace(/\/+$/, "") === "/admin"
  );
}

function isCrmRoute(): boolean {
  return (
    window.location.hash === "#crm" ||
    window.location.pathname.replace(/\/+$/, "") === "/crm"
  );
}

function getBillIdFromRoute(): string | null {
  const hash = window.location.hash;
  if (hash.startsWith("#bill/")) {
    const id = decodeURIComponent(hash.slice("#bill/".length).trim());
    return id || null;
  }
  const cleanPath = window.location.pathname.replace(/\/+$/, "");
  if (cleanPath.startsWith("/bill/")) {
    const id = decodeURIComponent(cleanPath.slice("/bill/".length).trim());
    return id || null;
  }
  return null;
}

function isContactRoute(): boolean {
  return (
    window.location.hash === "#contact" ||
    window.location.pathname.replace(/\/+$/, "") === "/contact"
  );
}

function isAboutRoute(): boolean {
  return (
    window.location.hash === "#about" ||
    window.location.pathname.replace(/\/+$/, "") === "/about"
  );
}

function isReviewsRoute(): boolean {
  return (
    window.location.hash === "#reviews" ||
    window.location.pathname.replace(/\/+$/, "") === "/reviews"
  );
}

function isGalleryRoute(): boolean {
  return (
    window.location.hash === "#gallery" ||
    window.location.pathname.replace(/\/+$/, "") === "/gallery"
  );
}

function isBlogRoute(): boolean {
  const cleanPath = window.location.pathname.replace(/\/+$/, "");
  return (
    window.location.hash === "#blogs" ||
    window.location.hash === "#blog" ||
    cleanPath === "/blogs" ||
    cleanPath === "/blog"
  );
}

function isBookRoute(): boolean {
  return (
    window.location.hash === "#book" ||
    window.location.pathname.replace(/\/+$/, "") === "/book"
  );
}

const POLICY_SLUGS: readonly LegalPolicySlug[] = [
  "privacy-policy",
  "refund-policy",
  "terms-and-conditions",
  "data-security-policy",
];

function getPolicyFromRoute(): LegalPolicySlug | null {
  const hash = window.location.hash.replace(/^#/, "").trim();
  if ((POLICY_SLUGS as readonly string[]).includes(hash)) {
    return hash as LegalPolicySlug;
  }
  const cleanPath = window.location.pathname.replace(/^\/+|\/+$/g, "").trim();
  if ((POLICY_SLUGS as readonly string[]).includes(cleanPath)) {
    return cleanPath as LegalPolicySlug;
  }
  return null;
}

function isPackagesRoute(): boolean {
  return (
    window.location.hash === "#packages" ||
    window.location.pathname.replace(/\/+$/, "") === "/packages"
  );
}

function isUnknownPackageSlug(): boolean {
  return (
    window.location.hash.startsWith("#package/") && !getPackageFromHash()
  );
}

export function App() {
  const [targetedRoute, setTargetedRoute] = useState<TargetedRoute | null>(
    null
  );
  const [selectedPackage, setSelectedPackage] = useState<TourPackage | null>(
    () => getPackageFromHash()
  );
  const [showBusServices, setShowBusServices] = useState<boolean>(() =>
    isBusServicesRoute()
  );
  const [showAdminPanel, setShowAdminPanel] = useState<boolean>(() =>
    isAdminRoute()
  );
  const [showCrmPage, setShowCrmPage] = useState<boolean>(() => isCrmRoute());
  const [publicBillId, setPublicBillId] = useState<string | null>(() =>
    getBillIdFromRoute()
  );
  const [showReviewsPage, setShowReviewsPage] = useState<boolean>(() =>
    isReviewsRoute()
  );
  const [showGalleryPage, setShowGalleryPage] = useState<boolean>(() =>
    isGalleryRoute()
  );
  const [showBlogPage, setShowBlogPage] = useState<boolean>(() =>
    isBlogRoute()
  );
  const [showBookPage, setShowBookPage] = useState<boolean>(() =>
    isBookRoute()
  );
  const [activePolicySlug, setActivePolicySlug] =
    useState<LegalPolicySlug | null>(() => getPolicyFromRoute());
  const [showContactPage, setShowContactPage] = useState<boolean>(() =>
    isContactRoute()
  );
  const [showAboutPage, setShowAboutPage] = useState<boolean>(() =>
    isAboutRoute()
  );
  const [showPackagesPage, setShowPackagesPage] = useState<boolean>(
    () => isPackagesRoute() || isUnknownPackageSlug()
  );
  const [returnToPackagesPage, setReturnToPackagesPage] = useState(false);

  useEffect(() => {
    if (
      (window.location.hash === "#admin" || window.location.hash === "#crm") &&
      window.location.pathname.replace(/\/+$/, "") !== "/admin"
    ) {
      window.location.replace("/admin");
      return;
    }
    const syncRoute = () => {
      if (
        (window.location.hash === "#admin" || window.location.hash === "#crm") &&
        window.location.pathname.replace(/\/+$/, "") !== "/admin"
      ) {
        window.location.replace("/admin");
        return;
      }
      const nextPkg = getPackageFromHash();
      setSelectedPackage(nextPkg);
      setShowBusServices(!nextPkg && isBusServicesRoute());
      setShowAdminPanel(!nextPkg && isAdminRoute());
      setShowCrmPage(!nextPkg && isCrmRoute());
      setPublicBillId(!nextPkg ? getBillIdFromRoute() : null);
      setShowReviewsPage(!nextPkg && isReviewsRoute());
      setShowGalleryPage(!nextPkg && isGalleryRoute());
      setShowBlogPage(!nextPkg && isBlogRoute());
      setShowBookPage(!nextPkg && isBookRoute());
      setActivePolicySlug(!nextPkg ? getPolicyFromRoute() : null);
      setShowContactPage(!nextPkg && isContactRoute());
      setShowAboutPage(!nextPkg && isAboutRoute());
      setShowPackagesPage(
        !nextPkg && (isPackagesRoute() || isUnknownPackageSlug())
      );
    };
    window.addEventListener("hashchange", syncRoute);
    window.addEventListener("popstate", syncRoute);
    window.addEventListener(PACKAGES_STORE_EVENT, syncRoute);
    return () => {
      window.removeEventListener("hashchange", syncRoute);
      window.removeEventListener("popstate", syncRoute);
      window.removeEventListener(PACKAGES_STORE_EVENT, syncRoute);
    };
  }, []);

  const clearRoutePathIfSubpage = () => {
    const cleanPath = window.location.pathname.replace(/\/+$/, "");
    if (
      cleanPath === "/bus-services" ||
      cleanPath === "/admin" ||
      cleanPath === "/crm" ||
      cleanPath === "/reviews" ||
      cleanPath === "/gallery" ||
      cleanPath === "/blogs" ||
      cleanPath === "/blog" ||
      cleanPath === "/book" ||
      cleanPath === "/privacy-policy" ||
      cleanPath === "/refund-policy" ||
      cleanPath === "/terms-and-conditions" ||
      cleanPath === "/data-security-policy" ||
      cleanPath === "/packages" ||
      cleanPath === "/contact" ||
      cleanPath === "/about"
    ) {
      window.history.replaceState(null, "", "/");
    }
  };

  const handleOpenPackage = (pkg: TourPackage, fromPackagesPage = false) => {
    setReturnToPackagesPage(fromPackagesPage);
    setShowBusServices(false);
    setShowAdminPanel(false);
    setShowCrmPage(false);
    setShowReviewsPage(false);
    setShowGalleryPage(false);
    setShowBlogPage(false);
    setShowBookPage(false);
    setActivePolicySlug(null);
    setShowContactPage(false);
    setShowAboutPage(false);
    setShowPackagesPage(false);
    setSelectedPackage(pkg);
    window.location.hash = `package/${pkg.slug}`;
  };

  const handleOpenPackageSlug = (slug: string) => {
    const matched = getManagedPackages().find((item) => item.slug === slug);
    if (matched) {
      handleOpenPackage(matched);
    }
  };

  const handleBackToPackages = () => {
    setSelectedPackage(null);
    setShowBusServices(false);
    setShowAdminPanel(false);
    setShowCrmPage(false);
    setShowReviewsPage(false);
    setShowGalleryPage(false);
    setShowBlogPage(false);
    setShowBookPage(false);
    setActivePolicySlug(null);
    setShowContactPage(false);
    setShowAboutPage(false);
    if (returnToPackagesPage) {
      setShowPackagesPage(true);
      window.location.hash = "packages";
      return;
    }
    setShowPackagesPage(false);
    clearRoutePathIfSubpage();
    window.location.hash = "second-section";
  };

  const handleBackHome = () => {
    if (
      isRunningStandalone() &&
      window.location.pathname.replace(/\/+$/, "").startsWith("/admin")
    ) {
      window.open("/", "_blank", "noopener,noreferrer");
      return;
    }
    setShowBusServices(false);
    setShowAdminPanel(false);
    setShowCrmPage(false);
    setShowReviewsPage(false);
    setShowGalleryPage(false);
    setShowBlogPage(false);
    setShowBookPage(false);
    setActivePolicySlug(null);
    setShowContactPage(false);
    setShowAboutPage(false);
    setShowPackagesPage(false);
    clearRoutePathIfSubpage();
    window.location.hash = "hero-section";
  };

  const handleOpenPolicy = (slug: LegalPolicySlug) => {
    setSelectedPackage(null);
    setShowAdminPanel(false);
    setShowCrmPage(false);
    setShowBusServices(false);
    setShowReviewsPage(false);
    setShowGalleryPage(false);
    setShowBlogPage(false);
    setShowContactPage(false);
    setShowAboutPage(false);
    setShowPackagesPage(false);
    setActivePolicySlug(slug);
    window.location.hash = slug;
  };

  const handleNavigateSection = (sectionHash: string) => {
    const cleanHash = sectionHash.replace(/^#/, "");
    if ((POLICY_SLUGS as readonly string[]).includes(cleanHash)) {
      handleOpenPolicy(cleanHash as LegalPolicySlug);
      return;
    }

    setActivePolicySlug(null);
    if (sectionHash === "#packages") {
      setSelectedPackage(null);
      setShowAdminPanel(false);
      setShowCrmPage(false);
      setShowBusServices(false);
      setShowReviewsPage(false);
      setShowGalleryPage(false);
      setShowBlogPage(false);
      setShowBookPage(false);
      setShowContactPage(false);
      setShowAboutPage(false);
      setShowPackagesPage(true);
      window.location.hash = "packages";
      return;
    }

    if (sectionHash === "#bus-services") {
      setSelectedPackage(null);
      setShowAdminPanel(false);
      setShowCrmPage(false);
      setShowReviewsPage(false);
      setShowGalleryPage(false);
      setShowBlogPage(false);
      setShowBookPage(false);
      setShowContactPage(false);
      setShowAboutPage(false);
      setShowPackagesPage(false);
      setShowBusServices(true);
      window.location.hash = "bus-services";
      return;
    }

    if (sectionHash === "#reviews") {
      setSelectedPackage(null);
      setShowAdminPanel(false);
      setShowCrmPage(false);
      setShowBusServices(false);
      setShowGalleryPage(false);
      setShowBlogPage(false);
      setShowBookPage(false);
      setShowContactPage(false);
      setShowAboutPage(false);
      setShowPackagesPage(false);
      setShowReviewsPage(true);
      window.location.hash = "reviews";
      return;
    }

    if (sectionHash === "#gallery") {
      setSelectedPackage(null);
      setShowAdminPanel(false);
      setShowCrmPage(false);
      setShowBusServices(false);
      setShowReviewsPage(false);
      setShowBlogPage(false);
      setShowContactPage(false);
      setShowAboutPage(false);
      setShowPackagesPage(false);
      setShowGalleryPage(true);
      window.location.hash = "gallery";
      return;
    }

    if (sectionHash === "#blogs" || sectionHash === "#blog") {
      setSelectedPackage(null);
      setShowAdminPanel(false);
      setShowCrmPage(false);
      setShowBusServices(false);
      setShowReviewsPage(false);
      setShowGalleryPage(false);
      setShowBookPage(false);
      setShowContactPage(false);
      setShowAboutPage(false);
      setShowPackagesPage(false);
      setShowBlogPage(true);
      window.location.hash = "blogs";
      return;
    }

    if (sectionHash === "#contact") {
      setSelectedPackage(null);
      setShowAdminPanel(false);
      setShowCrmPage(false);
      setShowBusServices(false);
      setShowReviewsPage(false);
      setShowGalleryPage(false);
      setShowBlogPage(false);
      setShowAboutPage(false);
      setShowPackagesPage(false);
      setShowContactPage(true);
      window.location.hash = "contact";
      return;
    }

    if (sectionHash === "#about") {
      setSelectedPackage(null);
      setShowAdminPanel(false);
      setShowCrmPage(false);
      setShowBusServices(false);
      setShowReviewsPage(false);
      setShowGalleryPage(false);
      setShowBlogPage(false);
      setShowBookPage(false);
      setShowContactPage(false);
      setShowPackagesPage(false);
      setShowAboutPage(true);
      window.location.hash = "about";
      return;
    }

    if (sectionHash === "#book") {
      setSelectedPackage(null);
      setShowAdminPanel(false);
      setShowCrmPage(false);
      setShowBusServices(false);
      setShowReviewsPage(false);
      setShowGalleryPage(false);
      setShowBlogPage(false);
      setShowContactPage(false);
      setShowAboutPage(false);
      setShowPackagesPage(false);
      setShowBookPage(true);
      window.location.hash = "book";
      return;
    }

    if (sectionHash === "#admin") {
      if (window.location.pathname.replace(/\/+$/, "") !== "/admin") {
        window.location.assign("/admin");
        return;
      }
      setSelectedPackage(null);
      setShowBusServices(false);
      setShowReviewsPage(false);
      setShowGalleryPage(false);
      setShowBlogPage(false);
      setShowBookPage(false);
      setShowContactPage(false);
      setShowAboutPage(false);
      setShowPackagesPage(false);
      setShowCrmPage(false);
      setShowAdminPanel(true);
      return;
    }

    if (sectionHash === "#crm") {
      setSelectedPackage(null);
      setShowBusServices(false);
      setShowReviewsPage(false);
      setShowGalleryPage(false);
      setShowBlogPage(false);
      setShowBookPage(false);
      setShowContactPage(false);
      setShowAboutPage(false);
      setShowPackagesPage(false);
      setShowAdminPanel(false);
      setShowCrmPage(true);
      window.location.hash = "crm";
      return;
    }

    if (sectionHash.startsWith("#package/")) {
      const slug = sectionHash.replace("#package/", "").trim();
      handleOpenPackageSlug(slug);
      return;
    }

    if (
      selectedPackage ||
      showBusServices ||
      showAdminPanel ||
      showCrmPage ||
      showReviewsPage ||
      showGalleryPage ||
      showBlogPage ||
      showBookPage ||
      showContactPage ||
      showAboutPage ||
      showPackagesPage
    ) {
      setSelectedPackage(null);
      setShowBusServices(false);
      setShowAdminPanel(false);
      setShowCrmPage(false);
      setShowReviewsPage(false);
      setShowGalleryPage(false);
      setShowBlogPage(false);
      setShowBookPage(false);
      setShowContactPage(false);
      setShowAboutPage(false);
      setShowPackagesPage(false);
      clearRoutePathIfSubpage();
      window.setTimeout(() => {
        const target = document.querySelector(sectionHash);
        target?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    }
  };

  const handleRouteTargeted = (route: TargetedRoute) => {
    setTargetedRoute(route);
    if (route.matchedPackage) {
      handleOpenPackage(route.matchedPackage);
    }
  };

  const activeNavHref =
    showPackagesPage || selectedPackage
      ? "#packages"
      : showBusServices
        ? "#bus-services"
        : showGalleryPage
          ? "#gallery"
          : showBlogPage
            ? "#blogs"
            : showAboutPage
            ? "#about"
            : showContactPage
              ? "#contact"
              : !showReviewsPage &&
                  !activePolicySlug &&
                  !showAdminPanel &&
                  !showCrmPage
                ? "#hero-section"
                : undefined;

  const isStandaloneCrm =
    showAdminPanel || showCrmPage || showBookPage || Boolean(publicBillId);

  return (
    <MotionConfig reducedMotion="user">
      {!isStandaloneCrm && <Preloader />}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[120] focus:rounded-full focus:bg-[#06214c] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>
      <div className="relative min-h-screen">
        <div className="relative z-10">
          {!isStandaloneCrm && (
            <>
              <AnnouncementBar onSelectOfferSlug={handleOpenPackageSlug} />
              <Navbar
                activeHref={activeNavHref}
                onNavigateSection={handleNavigateSection}
              />
            </>
          )}

          <main id="main-content">
            <ErrorBoundary>
            {publicBillId ? (
              <Suspense fallback={<RoutePageSkeleton />}>
                <PublicBillPage billId={publicBillId} />
              </Suspense>
            ) : selectedPackage ? (
              <Suspense fallback={<RoutePageSkeleton />}>
                <PackageDetailPage
                  pkg={selectedPackage}
                  onBack={handleBackToPackages}
                />
              </Suspense>
            ) : showAdminPanel || showCrmPage ? (
              <Suspense fallback={<RoutePageSkeleton />}>
                <CrmSystemPage onBack={handleBackHome} initialTab="overview" />
              </Suspense>
            ) : showBookPage ? (
              <Suspense fallback={<RoutePageSkeleton />}>
                <BookTripPage onBack={handleBackHome} />
              </Suspense>
            ) : showBusServices ? (
              <Suspense fallback={<RoutePageSkeleton />}>
                <BusServicesPage onBack={handleBackHome} />
              </Suspense>
            ) : showReviewsPage ? (
              <Suspense fallback={<RoutePageSkeleton />}>
                <ReviewsPage onBack={handleBackHome} />
              </Suspense>
            ) : showGalleryPage ? (
              <Suspense fallback={<RoutePageSkeleton />}>
                <GalleryPage onBack={handleBackHome} />
              </Suspense>
            ) : showBlogPage ? (
              <Suspense fallback={<RoutePageSkeleton />}>
                <BlogPage onBack={handleBackHome} />
              </Suspense>
            ) : activePolicySlug ? (
              <Suspense fallback={<RoutePageSkeleton />}>
                <LegalPolicyPage
                  policySlug={activePolicySlug}
                  onSelectPolicy={handleOpenPolicy}
                  onBack={handleBackHome}
                />
              </Suspense>
            ) : showContactPage ? (
              <Suspense fallback={<RoutePageSkeleton />}>
                <ContactPage onBack={handleBackHome} />
              </Suspense>
            ) : showAboutPage ? (
              <Suspense fallback={<RoutePageSkeleton />}>
                <AboutPage onBack={handleBackHome} />
              </Suspense>
            ) : showPackagesPage ? (
              <Suspense fallback={<RoutePageSkeleton />}>
                <PackagesPage
                  onBack={handleBackHome}
                  onSelectPackage={(pkg) => handleOpenPackage(pkg, true)}
                />
              </Suspense>
            ) : (
              <>
                <HeroSkeleton onRouteTargeted={handleRouteTargeted} />
                <Suspense fallback={<SectionBandSkeleton />}>
                  <SecondSectionSkeleton
                    targetedRoute={targetedRoute}
                    onSelectPackage={(pkg) => handleOpenPackage(pkg, false)}
                    onOpenAllPackages={() => handleNavigateSection("#packages")}
                  />
                  <AboutSection />
                  <FourthSectionSkeleton />
                  <ServicesSection />
                  <ReviewsSection />
                  <GallerySection
                    onOpenGallery={() => handleNavigateSection("#gallery")}
                  />
                  <FaqSection />
                  <ContactSection />
                </Suspense>
              </>
            )}
            </ErrorBoundary>
          </main>

          {!isStandaloneCrm && (
            <Suspense fallback={<FooterSkeleton />}>
              <FooterSection onNavigateSection={handleNavigateSection} />
            </Suspense>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}

export default App;
