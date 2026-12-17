"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { Suspense, useEffect } from "react";
import { useState } from "react";
import { Alert, Badge, Button, Drawer, Menu } from "antd";
import { LinkButton } from "@/components/ui/link-button";
import {
  CloseOutlined, MenuOutlined, ShoppingOutlined, UserOutlined,
} from "@ant-design/icons";
import { useAuth, useCart } from "@/components/site-provider";
import { nav } from "./pages/shared";
import { MaintenancePage } from "./pages/maintenance";

const RouteLoading = () => <p className="page-intro" role="status">Loading page…</p>;
const HomePage = dynamic(() => import("./pages/home-page").then((module) => module.HomePage), { loading: RouteLoading });
const { Listing, ProductPage, Collections, Artists } = {
  Listing: dynamic(() => import("./pages/catalog-pages").then((module) => module.Listing), { loading: RouteLoading }),
  ProductPage: dynamic(() => import("./pages/catalog-pages").then((module) => module.ProductPage), { loading: RouteLoading }),
  Collections: dynamic(() => import("./pages/catalog-pages").then((module) => module.Collections), { loading: RouteLoading }),
  Artists: dynamic(() => import("./pages/catalog-pages").then((module) => module.Artists), { loading: RouteLoading }),
};
const { Cart, Checkout } = {
  Cart: dynamic(() => import("./pages/commerce-pages").then((module) => module.Cart), { loading: RouteLoading }),
  Checkout: dynamic(() => import("./pages/commerce-pages").then((module) => module.Checkout), { loading: RouteLoading }),
};
const { AccountPage, OrderDetail } = {
  AccountPage: dynamic(() => import("./pages/account-pages").then((module) => module.AccountPage), { loading: RouteLoading }),
  OrderDetail: dynamic(() => import("./pages/account-pages").then((module) => module.OrderDetail), { loading: RouteLoading }),
};
const { About, Contact, Generic } = {
  About: dynamic(() => import("./pages/static-pages").then((module) => module.About), { loading: RouteLoading }),
  Contact: dynamic(() => import("./pages/static-pages").then((module) => module.Contact), { loading: RouteLoading }),
  Generic: dynamic(() => import("./pages/static-pages").then((module) => module.Generic), { loading: RouteLoading }),
};
const PaymentResult = dynamic(() => import("./pages/payment-result"), { loading: RouteLoading });
const FoundationPage = dynamic(() => import("./pages/foundation").then((module) => module.FoundationPage), { loading: RouteLoading });
const EventDetail = dynamic(() => import("@/features/foundation/event-detail").then((module) => module.EventDetail), { loading: RouteLoading });
const CafePage = dynamic(() => import("./pages/cafe").then((module) => module.CafePage), { loading: RouteLoading });
const TrackOrderPage = dynamic(() => import("./pages/track-order").then((module) => module.TrackOrderPage), { loading: RouteLoading });
const svgProps = {
  viewBox: "0 0 60 24",
  width: 60,
  height: 24,
  role: "img" as const,
  focusable: false as const,
};
const font = "Arial, Helvetica, sans-serif";

function VisaMark() {
  return (
    <svg {...svgProps} aria-label="Visa">
      <text x="30" y="18" textAnchor="middle" fontFamily={font} fontSize="18" fontWeight="800" fontStyle="italic" fill="#1A1F71">
        VISA
      </text>
    </svg>
  );
}

function PayPalMark() {
  return (
    <svg {...svgProps} aria-label="PayPal">
      <text x="30" y="17" textAnchor="middle" fontFamily={font} fontSize="13" fontWeight="800" fontStyle="italic">
        <tspan fill="#253B80">Pay</tspan>
        <tspan fill="#179BD7">Pal</tspan>
      </text>
    </svg>
  );
}


function MastercardMark() {
  return (
    <svg {...svgProps} aria-label="Mastercard">
      <circle cx="24" cy="12" r="9" fill="#EB001B" />
      <circle cx="36" cy="12" r="9" fill="#F79E1B" />
      <path d="M30 4.6a9 9 0 0 1 0 14.8 9 9 0 0 1 0-14.8z" fill="#FF5F00" />
    </svg>
  );
}

const payments = [
  { name: "Visa", Mark: VisaMark },
  { name: "PayPal", Mark: PayPalMark },
  { name: "Mastercard", Mark: MastercardMark },
];

function Header({ cart, open, onMenu, onCloseMenu, user, authLoading }: { cart: number; open: boolean; onMenu: () => void; onCloseMenu: () => void; user: ReturnType<typeof useAuth>["user"]; authLoading: boolean }) {
  const pathname = usePathname();
  const cartActive = pathname === "/cart" || pathname.startsWith("/cart/");
  const navItems = nav.map(([label, href]) => {
    const base = href.split("?")[0];
    const active = base === "/" ? pathname === "/" : pathname === base || pathname.startsWith(`${base}/`);
    return {
      key: href,
      className: active ? "nav-item-active" : undefined,
      label: <Link href={href} aria-current={active ? "page" : undefined}>{label}</Link>,
    };
  });
  const mobileNavItems = !user && !authLoading
    ? [...navItems, { key: "/login", label: <Link href="/login">Login</Link> }]
    : navItems;
  return (
    <header className="site-header">
      <Link className="wordmark" href="/" aria-label="Niyo Arts home">
        <Image className="brand-logo" src="/niyo-arts-rn-v.png" alt="Niyo Arts Gallery" width={250} height={143} priority />
      </Link>
      <Menu className="main-nav" mode="horizontal" selectable={false} items={navItems} />
      <div className="header-actions">
        <Link className="header-donate" href="https://flutterwave.com/donate/3q0feecbesln"><span className="donate-label-mobile">Donate</span><span className="donate-label-desktop">Donate to Foundation</span></Link>
        {user ? (
          user.role === "admin" ? (
            <LinkButton href="/admin" type="text" aria-label="Admin dashboard" icon={<UserOutlined />} />
          ) : (
            <LinkButton href="/account" type="text" aria-label="Account" icon={<UserOutlined />} />
          )
        ) : !authLoading ? (
          <Link className="header-login" href="/login">Login</Link>
        ) : null}
        <Badge count={cart} size="small" offset={[-3, 5]}>
          <LinkButton
            href="/cart"
            type="text"
            className={cartActive ? "header-icon-active" : undefined}
            aria-current={cartActive ? "page" : undefined}
            aria-label={`Cart, ${cart} items`}
            icon={<ShoppingOutlined />}
          />
        </Badge>
        <Button
          className="menu-toggle"
          type="text"
          onClick={onMenu}
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          icon={open ? <CloseOutlined /> : <MenuOutlined />}
        />
      </div>
      <Drawer title="Explore Niyo Arts" placement="left" open={open} onClose={onCloseMenu} className="store-nav-drawer">
        <Menu mode="vertical" selectable={false} items={mobileNavItems} onClick={onCloseMenu} />
      </Drawer>
    </header>
  );
}



export default function SiteApp({ path }: { path: string }) {
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [maintenance, setMaintenance] = useState(false);
  useEffect(() => {
    const showMaintenance = () => setMaintenance(true);
    window.addEventListener("niyo:maintenance", showMaintenance);
    return () => window.removeEventListener("niyo:maintenance", showMaintenance);
  }, []);
  const {
    items: cart,
    add,
    remove,
    clear,
    orderPlaced,
    subtotal: cartSubtotal,
    currency: cartCurrency,
    loading: cartLoading,
    error: cartError,
    cartId,
    clearError,
  } = useCart();
  const { user, authLoading } = useAuth();
  if (maintenance || path === "/maintenance") return <MaintenancePage />;
  const addAndCheckout = async (product: Parameters<typeof add>[0]) => {
    await add(product);
    router.push("/checkout");
  };
  const route = path.replace(/^\//, "").split("/");
  const isHome = path === "/" || !path;
  const showStorefrontChrome = route[0] !== "admin";
  let body: React.ReactNode;

  if (isHome) {
    body = <HomePage onAdd={addAndCheckout} adding={cartLoading} />;
  } else if ((route[0] === "shop" || route[0] === "gallery") && route[1]) {
    body = <ProductPage slug={route[1]} onAdd={addAndCheckout} adding={cartLoading} />;
  } else if (route[0] === "shop" || route[0] === "gallery") {
    body = <Listing mode={route[0]} onAdd={addAndCheckout} adding={cartLoading} />;
  } else if (route[0] === "search") {
    body = <Listing mode="search" onAdd={addAndCheckout} adding={cartLoading} />;
  } else if (route[0] === "cart") {
    body = <Cart
      items={cart}
      remove={remove}
      clear={clear}
      subtotal={cartSubtotal}
      currency={cartCurrency}
      loading={cartLoading || authLoading}
      error={cartError}
    />;
  } else if (route[0] === "checkout") {
    body = <Checkout
      items={cart}
      cartId={cartId}
      subtotal={cartSubtotal}
      currency={cartCurrency}
      loading={cartLoading}
      orderPlaced={orderPlaced}
    />;
  } else if (route[0] === "track-order") {
    body = <TrackOrderPage />;
  } else if (route[0] === "payment-result") {
    body = (
      <Suspense fallback={<p className="page-intro" role="status">Loading payment result…</p>}>
        <PaymentResult />
      </Suspense>
    );
  } else if (route[0] === "collections") {
    body = <Collections slug={route[1]} />;
  } else if (route[0] === "artists") {
    body = <Artists slug={route[1]} />;
  } else if (route[0] === "about") {
    body = <About />;
  } else if (route[0] === "account") {
    body = <AccountPage mode="account" />;
  } else if (route[0] === "login") {
    body = <AccountPage mode="login" />;
  } else if (route[0] === "register") {
    body = <AccountPage mode="register" />;
  } else if (route[0] === "forgot-password") {
    body = <AccountPage mode="forgot-password" />;
  } else if (route[0] === "reset-password") {
    body = <AccountPage mode="reset-password" />;
  } else if (route[0] === "orders" && route[1]) {
    body = <OrderDetail reference={route[1]} />;
  } else if (route[0] === "orders") {
    body = <AccountPage mode="account" />;
  } else if (route[0] === "shipping") {
    body = <Generic title="Shipping & returns" eyebrow="Niyo / info" />;
  } else if (route[0] === "contact") {
    body = <Contact />;
  }
  else if (route[0] === "foundation") {
    body = <FoundationPage />;
  }  
  else if (route[0] === "events" && route[1]) {
    body = <EventDetail id={route[1]} />;
  }
  else if (route[0] === "cafe") {
    body = <CafePage />;
  }
  else {
    body = <Generic title="Page not found" eyebrow="Niyo / 404" />;
  }

  return (
    <>
      {showStorefrontChrome && (
        <>
          <Header
            cart={cart.length}
            open={menu}
            onMenu={() => setMenu((isOpen) => !isOpen)}
            onCloseMenu={() => setMenu(false)}
            user={user}
            authLoading={authLoading}
          />
          {cartError && (
            <Alert
              type="error"
              showIcon
              closable
              onClose={clearError}
              title={cartError}
              description={!user && <Link href="/login?returnTo=%2Fcart">Sign in to restore your cart</Link>}
            />
          )}
        </>
      )}
      {body}
      {showStorefrontChrome && <Footer />}
    </>
  );
}


/* ---------- Footer ---------- */
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        {/* Brand */}
        <div className="footer-brand">
          <Link href="/" aria-label="Niyo Arts home">
            <Image
              className="footer-brand-logo"
              src="/niyo-arts-x.png"
              alt="Niyo Arts Gallery"
              width={250}
              height={143}
            />
          </Link>
          <p className="footer-tagline">Art Center and Café · Kigali, Rwanda</p>
          <address className="footer-address">
            <span>25 KG 572 Street, Kigali, Rwanda</span>
            <a href="tel:+250788932111">+250 788 932 111</a>
          </address>
        </div>

        {/* Links */}
        <nav className="footer-links" aria-label="Footer">
          <div>
            <h3>Explore</h3>
            {nav.slice(0, 4).map(([label, href]) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </div>
          <div>
            <h3>Info</h3>
            <Link href="/about">About Niyo</Link>
            <Link href="/shipping">Shipping &amp; returns</Link>
            <Link href="/track-order">Track an order</Link>
            <Link href="/contact">Contact</Link>
          </div>
          <div>
            <h3>Follow</h3>
            <Link href="https://www.instagram.com/niyoartscenter/" target="_blank" rel="noopener noreferrer">
              Instagram
            </Link>
            <Link href="https://twitter.com/niyoartscenter" target="_blank" rel="noopener noreferrer">
              Twitter
            </Link>
          </div>
        </nav>
      </div>

      {/* Bottom bar */}
      <div className="footer-bottom">
        <span>&copy; {new Date().getFullYear()} Niyo Arts Center. All rights reserved.</span>
        <div className="footer-payments">
     
          <ul className="payments-list" aria-label="Accepted payment methods">
            {payments.map(({ name, Mark }) => (
              <li key={name} className="payment-badge" title={name}>
                <Mark />
              </li>
            ))}
            <li className="payment-badge payment-text" title="Cash on delivery">
              <span>Cash on<br />Delivery</span>
            </li>
          </ul>
        </div>
        <span className="footer-legal">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </span>
      </div>
    </footer>
  );
}

