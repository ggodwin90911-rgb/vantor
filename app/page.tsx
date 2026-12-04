
"use client";

import { useEffect, useState } from "react";

export default function Home() {
  const [bagCount, setBagCount] = useState(0);

  useEffect(() => {
    const savedCart = localStorage.getItem("vantor-cart");

    if (savedCart) {
      try {
        const cart = JSON.parse(savedCart);
        const count = cart.reduce(
          (total: number, item: { quantity: number }) =>
            total + item.quantity,
          0
        );

        setBagCount(count);
      } catch {
        setBagCount(0);
      }
    }
  }, []);

  return (
    <main className="min-h-screen bg-[#F5F0E8] text-[#30251F]">

      {/* Navigation */}
      <nav className="flex flex-wrap items-center justify-between gap-y-4 border-b border-[#D8CCBD] px-4 py-4 sm:px-6 md:flex-nowrap md:px-12 md:py-5">

        {/* Brand Logo */}
        <a
          href="/"
          className="text-2xl font-black tracking-[0.2em] sm:text-3xl"
        >
          VANTOR
        </a>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-8 text-sm font-medium uppercase tracking-wider md:flex">
          <a href="/" className="hover:text-[#9A765C]">
            Home
          </a>
          <a href="/shop" className="hover:text-[#9A765C]">
            Shop
          </a>
          <a href="/shop" className="hover:text-[#9A765C]">
            New Arrivals
          </a>
          <a href="/shop" className="hover:text-[#9A765C]">
            Collections
          </a>
        </div>

        {/* Mobile and Desktop Action Links */}
        <div className="flex w-full items-center justify-between gap-2 text-xs font-medium sm:text-sm md:w-auto md:justify-start md:gap-5">

          <a
            href="/shop"
            aria-label="Search"
            className="hover:text-[#9A765C]"
          >
            Search
          </a>

          <a
            href="/shop"
            className="hover:text-[#9A765C] md:hidden"
          >
            Shop
          </a>

          <a
            href="/account"
            aria-label="Account"
            className="hover:text-[#9A765C]"
          >
            Account
          </a>

          <a
            href="/cart"
            aria-label="Shopping bag"
            className="hover:text-[#9A765C]"
          >
            Bag ({bagCount})
          </a>
        </div>
      </nav>

      {/* Hero Section */}
      <section
        className="relative flex min-h-[650px] items-center overflow-hidden bg-[#49382D] bg-cover bg-center px-6 py-20 md:px-16"
        style={{
          backgroundImage:
            "linear-gradient(90deg, rgba(25,18,14,0.85), rgba(25,18,14,0.15)), url('https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=2000&q=85')",
        }}
      >
        <div className="relative z-10 max-w-2xl text-white">
          <p className="mb-5 text-sm font-medium tracking-[0.35em] text-[#E4CDB5]">
            THE NEW MENSWEAR COLLECTION
          </p>

          <h1 className="text-5xl font-bold leading-tight tracking-tight md:text-7xl">
            DRESS
            <br />
            BEYOND
            <br />
            ORDINARY.
          </h1>

          <p className="mt-6 max-w-lg text-base leading-7 text-[#E8DED4] md:text-lg">
            Modern essentials. Bold identity. Everyday confidence.
            Discover a new standard of men's fashion with VANTOR.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <a
              href="#collections"
              className="bg-[#F5F0E8] px-8 py-4 text-sm font-semibold tracking-widest text-[#30251F] transition hover:bg-[#D8C3AE]"
            >
              SHOP NOW
            </a>

            <a
              href="#new-arrivals"
              className="border border-white px-8 py-4 text-sm font-semibold tracking-widest text-white transition hover:bg-white hover:text-[#30251F]"
            >
              EXPLORE COLLECTION
            </a>
          </div>
        </div>

        <div className="absolute bottom-8 right-10 hidden text-xs tracking-[0.3em] text-white/80 md:block">
          VANTOR — EST. 2026
        </div>
      </section>

      {/* Featured Collection */}
      <section
        id="new-arrivals"
        className="bg-[#F5F0E8] px-6 py-20 md:px-12"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex items-end justify-between">
            <div>
              <p className="text-xs tracking-[0.3em] text-[#9A765C]">
                CURATED FOR YOU
              </p>

              <h2 className="mt-3 text-3xl font-bold tracking-wide text-[#30251F] md:text-4xl">
                FEATURED COLLECTION
              </h2>
            </div>

            <a href="#" className="hidden text-sm underline md:block">
              VIEW ALL
            </a>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                name: "CASUAL WEAR",
                image: "photo-1515886657613-9f3515b0c78f",
              },
              {
                name: "STREETWEAR",
                image: "photo-1523398002811-999ca8dec234",
              },
              {
                name: "SMART STYLE",
                image: "photo-1617137968427-85924c800a22",
              },
            ].map((item) => (
              <a href="#" key={item.name} className="group">
                <div className="h-[420px] overflow-hidden bg-[#E5D8C8]">
                  <img
                    src={`https://images.unsplash.com/${item.image}?auto=format&fit=crop&w=800&q=85`}
                    alt={item.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>

                <h3 className="mt-4 text-lg font-semibold tracking-wider text-[#30251F]">
                  {item.name}
                </h3>

                <p className="mt-1 text-sm text-[#9A765C]">
                  EXPLORE NOW →
                </p>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      <section
        id="shop"
        className="bg-white px-6 py-20 md:px-12"
      >
        <div className="mx-auto max-w-7xl">
          <p className="text-xs tracking-[0.3em] text-[#9A765C]">
            THE LATEST EDIT
          </p>

          <h2 className="mb-10 mt-3 text-3xl font-bold text-[#30251F] md:text-4xl">
            NEW ARRIVALS
          </h2>

          <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
            {[
              {
                name: "Classic Oversized Shirt",
                price: "₹1,499",
                image: "photo-1596755094514-f87e34085b2c",
              },
              {
                name: "Premium Casual Jacket",
                price: "₹2,499",
                image: "photo-1551028719-00167b16eac5",
              },
              {
                name: "Essential White T-Shirt",
                price: "₹799",
                image: "photo-1521572163474-6864f9cf17ab",
              },
              {
                name: "Modern Streetwear Outfit",
                price: "₹1,899",
                image: "photo-1515886657613-9f3515b0c78f",
              },
            ].map((product) => (
              <div key={product.name} className="group">
                <div className="aspect-[3/4] overflow-hidden bg-[#F5F0E8]">
                  <img
                    src={`https://images.unsplash.com/${product.image}?auto=format&fit=crop&w=700&q=85`}
                    alt={product.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>

                <h3 className="mt-4 text-sm font-medium text-[#30251F] md:text-base">
                  {product.name}
                </h3>

                <p className="mt-2 font-semibold text-[#9A765C]">
                  {product.price}
                </p>

                <a
                  href="/shop"
                  className="mt-3 inline-block border-b border-[#30251F] pb-1 text-xs tracking-wider"
                >
                  VIEW PRODUCT
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose VANTOR */}
      <section className="bg-[#F5F0E8] px-6 py-20 md:px-12">
        <div className="mx-auto max-w-7xl text-center">
          <p className="text-xs tracking-[0.3em] text-[#9A765C]">
            THE VANTOR STANDARD
          </p>

          <h2 className="mt-3 text-3xl font-bold text-[#30251F] md:text-4xl">
            MORE THAN JUST FASHION
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#74665C]">
            Designed for confidence. Created for everyday life.
            Discover a style that feels like you.
          </p>

          <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3">
            <div>
              <h3 className="text-lg font-semibold text-[#30251F]">
                PREMIUM QUALITY
              </h3>

              <p className="mt-3 text-sm leading-6 text-[#74665C]">
                Thoughtfully selected styles with attention to detail.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-[#30251F]">
                EVERYDAY COMFORT
              </h3>

              <p className="mt-3 text-sm leading-6 text-[#74665C]">
                Fashion designed to fit your everyday lifestyle.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-[#30251F]">
                YOUR UNIQUE STYLE
              </h3>

              <p className="mt-3 text-sm leading-6 text-[#74665C]">
                Express your personality with modern menswear.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Newsletter Section */}
      <section className="bg-[#E9DFD2] px-6 py-20 text-center">
        <p className="text-xs tracking-[0.3em] text-[#96775D]">
          STAY IN STYLE
        </p>

        <h2 className="mt-4 text-3xl font-bold text-[#30251F] md:text-4xl">
          JOIN THE VANTOR COMMUNITY
        </h2>

        <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-[#74665C]">
          Get updates on new collections, exclusive launches and more.
        </p>

        <form className="mx-auto mt-8 flex max-w-lg flex-col gap-3 sm:flex-row">
          <input
            type="email"
            placeholder="Enter your email address"
            className="min-w-0 flex-1 border border-[#B9A28E] bg-[#F5F0E8] px-5 py-4 text-sm outline-none"
          />

          <button
            type="button"
            className="bg-[#30251F] px-8 py-4 text-sm font-semibold tracking-widest text-white hover:bg-[#5A4536]"
          >
            SUBSCRIBE
          </button>
        </form>
      </section>

      {/* Footer */}
      <footer className="bg-[#30251F] px-6 py-14 text-[#F5F0E8] md:px-12">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 md:grid-cols-4">
          <div>
            <h2 className="text-3xl font-black tracking-[0.2em]">
              VANTOR
            </h2>

            <p className="mt-4 text-sm leading-7 text-[#C7B7A7]">
              Modern essentials. Bold identity. Everyday confidence.
            </p>
          </div>

          <div>
            <h3 className="font-semibold">SHOP</h3>

            <ul className="mt-4 space-y-3 text-sm text-[#C7B7A7]">
              <li>
                <a href="#collections">Collections</a>
              </li>
              <li>
                <a href="#new-arrivals">New Arrivals</a>
              </li>
              <li>
                <a href="#shop">All Products</a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">HELP</h3>

            <ul className="mt-4 space-y-3 text-sm text-[#C7B7A7]">
              <li>
                <a href="#">Contact Us</a>
              </li>
              <li>
                <a href="#">Shipping Policy</a>
              </li>
              <li>
                <a href="#">Returns & Refunds</a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">FOLLOW US</h3>

            <p className="mt-4 text-sm text-[#C7B7A7]">
              Instagram · Facebook · Pinterest
            </p>
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-7xl border-t border-[#665448] pt-6 text-center text-xs text-[#C7B7A7]">
          © 2026 VANTOR. All rights reserved.
        </div>
      </footer>

    </main>
  );
}
