
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type Order = {
  id: number;
  total: number;
  status: string;
  payment_method: string;
  created_at: string;
};

export default function OrderSuccessPage() {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadOrder() {
      try {
        const orderId = new URLSearchParams(
          window.location.search
        ).get("orderId");

        if (!orderId) {
          throw new Error("Order ID not found.");
        }

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session) {
          throw new Error("Please log in to view your order.");
        }

        const response = await fetch(
          `/api/orders?id=${encodeURIComponent(orderId)}`,
          {
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Unable to load order.");
        }

        setOrder(result.order);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadOrder();
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F0E8] px-5 py-12 text-[#30251F]">
      <div className="w-full max-w-xl border border-[#D8CCBD] bg-[#FBF8F2] p-8 text-center md:p-12">

        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border-2 border-green-700 text-3xl font-bold text-green-700">
          ✓
        </div>

        <p className="text-sm tracking-[0.3em] text-[#8B735F]">
          VANTOR
        </p>

        <h1 className="mt-5 text-3xl font-bold tracking-wide">
          ORDER CONFIRMED!
        </h1>

        <p className="mt-4 text-[#78675A]">
          Thank you for shopping with VANTOR.
          Your order has been received successfully.
        </p>

        {loading && (
          <p className="mt-8 text-sm text-[#78675A]">
            Loading your order details...
          </p>
        )}

        {error && (
          <p className="mt-8 text-sm text-red-700">
            {error}
          </p>
        )}

        {order && (
          <div className="mt-8 space-y-5 border-y border-[#D8CCBD] py-6 text-left">

            <div className="flex justify-between gap-4">
              <span className="text-sm text-[#8B735F]">
                ORDER ID
              </span>
              <span className="font-semibold">
                #{order.id}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-sm text-[#8B735F]">
                ORDER STATUS
              </span>
              <span className="font-semibold">
                {order.status}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-sm text-[#8B735F]">
                PAYMENT METHOD
              </span>
              <span className="text-right font-semibold">
                {order.payment_method}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-sm text-[#8B735F]">
                ORDER TOTAL
              </span>
              <span className="font-semibold">
                ₹{Number(order.total).toLocaleString("en-IN")}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-sm text-[#8B735F]">
                ORDER DATE
              </span>
              <span className="text-right text-sm">
                {new Date(order.created_at).toLocaleDateString("en-IN")}
              </span>
            </div>

          </div>
        )}

        <Link
          href="/shop"
          className="mt-8 inline-block bg-[#30251F] px-8 py-4 text-sm font-semibold tracking-widest text-white transition hover:bg-[#5A4032]"
        >
          CONTINUE SHOPPING
        </Link>

        <p className="mt-8 text-xs tracking-wider text-[#8B735F]">
          THANK YOU FOR CHOOSING VANTOR
        </p>

      </div>
    </main>
  );
}
