
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const allowedPayments = [
  "UPI",
  "Credit / Debit Card",
  "Cash on Delivery",
];

function getClients() {
  if (!supabaseUrl || !publishableKey || !serviceRoleKey) {
    throw new Error("Supabase environment variables are missing.");
  }

  const authClient = createClient(supabaseUrl, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return { authClient, adminClient };
}

async function authenticate(request: NextRequest) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  const token = authorization.slice(7);

  if (!token) return null;

  const { authClient } = getClients();

  const {
    data: { user },
    error,
  } = await authClient.auth.getUser(token);

  if (error || !user) return null;

  return user;
}

// CREATE ORDER AND REDUCE STOCK
export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);

    if (!user) {
      return NextResponse.json(
        { error: "Please log in to place an order." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const requiredFields = [
      "customer_name",
      "email",
      "phone",
      "house_number",
      "street",
      "city",
      "state",
      "pin_code",
      "payment_method",
    ];

    for (const field of requiredFields) {
      if (
        typeof body[field] !== "string" ||
        !body[field].trim()
      ) {
        return NextResponse.json(
          { error: `Missing or invalid field: ${field}` },
          { status: 400 }
        );
      }
    }

    if (!allowedPayments.includes(body.payment_method)) {
      return NextResponse.json(
        { error: "Invalid payment method." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(body.items) ||
      body.items.length === 0
    ) {
      return NextResponse.json(
        { error: "Your cart is empty." },
        { status: 400 }
      );
    }

    const items = [];

    for (const item of body.items) {
      const id = Number(item?.id);
      const quantity = Number(item?.quantity);

      if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 10
      ) {
        return NextResponse.json(
          { error: "Invalid product or quantity." },
          { status: 400 }
        );
      }

      items.push({ id, quantity });
    }

    const { adminClient } = getClients();

    // The database function calculates the total,
    // checks stock, reduces stock and creates the order.
    const { data, error } = await adminClient.rpc(
      "create_order_with_stock",
      {
        p_order: {
          user_id: user.id,
          customer_name: body.customer_name.trim(),
          email: body.email.trim(),
          phone: body.phone.trim(),
          house_number: body.house_number.trim(),
          street: body.street.trim(),
          city: body.city.trim(),
          state: body.state.trim(),
          pin_code: body.pin_code.trim(),
          payment_method: body.payment_method,
          items,
        },
      }
    );

    if (error) {
      console.error("Order creation error:", error);

      if (error.message?.includes("INSUFFICIENT_STOCK")) {
        return NextResponse.json(
          {
            error:
              "Insufficient stock for one or more products. Please update your cart.",
          },
          { status: 409 }
        );
      }

      return NextResponse.json(
        { error: "Unable to place your order. Please try again." },
        { status: 500 }
      );
    }

    if (!data?.id) {
      return NextResponse.json(
        { error: "Order was not created successfully." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        message: "Order placed successfully.",
        order: data,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/orders error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred while placing your order." },
      { status: 500 }
    );
  }
}

// GET A CUSTOMER'S OWN ORDER
export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);

    if (!user) {
      return NextResponse.json(
        { error: "Please log in to view this order." },
        { status: 401 }
      );
    }

    const orderId = Number(
      request.nextUrl.searchParams.get("id")
    );

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return NextResponse.json(
        { error: "Invalid order ID." },
        { status: 400 }
      );
    }

    const { adminClient } = getClients();

    const { data, error } = await adminClient
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Order loading error:", error);

      return NextResponse.json(
        { error: "Unable to load order." },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ order: data });
  } catch (error) {
    console.error("GET /api/orders error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
